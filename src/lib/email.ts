/**
 * Transactional email for CMAC Beauty. Uses Resend (REST) when RESEND_API_KEY
 * is set. Without it, nothing is sent: in development the full message is
 * logged to the console (so links can be followed); in production only the
 * recipient + subject are logged (never tokens / reset links).
 *
 * This file resolves data (DB lookups) and sends; the look lives in
 * ./email-kit.ts and the copy in ./email-templates.ts (pure, previewable with
 * `npx tsx scripts/render-email-previews.ts`).
 *
 * Customer emails (EN/FR per order / account locale): order confirmation,
 * shipping/tracking notice, account welcome, password reset, Glow Club reward
 * code. Owner emails: new order, contact-form forward. Marketing email
 * (newsletter opt-in, welcome, birthday, campaigns) lives in ./marketing.ts.
 */
import type { Locale } from "@/i18n/messages";
import { BRAND } from "./brand";
import { prisma } from "./prisma";
import { UNLISTED_TAG, orderItems, type ShippingAddress } from "./shop";
import { SET_CONTENTS, SET_TAG } from "./sets";
import { isRetired } from "./retire";
import { mailingAddress } from "./integrations";
import { promoToMention } from "./promos";
import { deliveryWindow } from "./drops";
import { TIERS, merchandiseCents, pointsFor, tierFor } from "./loyalty-rules";
import { C, SANS, esc, eyebrow, h1, layout, panel, transactionalFooter } from "./email-kit";
import {
  renderAccountWelcome,
  renderGiftCard,
  renderGiftCardBalance,
  renderGiftCardReceipt,
  renderOrderConfirmation,
  renderOwnerOrder,
  renderPasswordReset,
  renderReferralBonus,
  renderRewardCode,
  renderShipped,
  type CardProduct,
  type ItemView,
  type LoyaltyView,
  type OrderView,
  type OwnerOrderView,
} from "./email-templates";

export { C, esc } from "./email-kit";

// ---------------------------------------------------------------------------
// Transport
// ---------------------------------------------------------------------------

export type SendInput = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  headers?: Record<string, string>;
};

/**
 * Sender shown to customers. Our domain is verified in Resend, so the default is
 * the public address; EMAIL_FROM can override it only with another address on
 * our domain (a resend.dev or third-party sender would be flagged by inboxes).
 */
export function emailFrom(): string {
  const env = process.env.EMAIL_FROM?.trim();
  if (env && /@cmacbeauty.ca>?$/i.test(env)) return env;
  return `${BRAND.name} <${BRAND.email}>`;
}

/** Logs an unsent email: full body in dev only (links / tokens never reach production logs). */
export function logUnsent(input: Pick<SendInput, "to" | "subject" | "text">): void {
  if (process.env.NODE_ENV !== "production") {
    console.info(`[email:dev] to=${input.to} subject="${input.subject}"\n${input.text}`);
  } else {
    console.info(`[email] not configured (RESEND_API_KEY unset) — skipped "${input.subject}"`);
  }
}

/** Sends one email. Returns true when Resend accepted it. */
export async function sendEmail(input: SendInput): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    logUnsent(input);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: emailFrom(),
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
        reply_to: input.replyTo,
        headers: input.headers,
      }),
    });
    if (!res.ok) {
      console.error(`[email] Resend responded ${res.status}: ${await res.text()}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[email] send failed", err);
    return false;
  }
}

/**
 * Where owner notifications go: the public CMAC mailbox always, plus
 * OWNER_NOTIFY_EMAIL / ADMIN_EMAIL when they point somewhere else. Order
 * alerts and contact messages are the two things that must never be missed,
 * so they land in both inboxes.
 */
export function ownerNotifyAddresses(): string[] {
  const extra = process.env.OWNER_NOTIFY_EMAIL || process.env.ADMIN_EMAIL || "";
  const list = [BRAND.email, ...extra.split(",")]
    .map((x) => x.trim().toLowerCase())
    .filter((x) => x.includes("@"));
  return [...new Set(list)];
}

/** First owner address (kept for callers that need a single recipient). */
export function ownerNotifyAddress(): string | null {
  return ownerNotifyAddresses()[0] ?? null;
}

// ---------------------------------------------------------------------------
// Legacy shell helpers (campaigns, contact forward)
// ---------------------------------------------------------------------------

/** Titled panel. */
export function card(title: string, inner: string): string {
  return panel(`${eyebrow(title)}${inner}`, { bg: C.cream, margin: "0 0 18px" });
}

/** Branded email shell. `footerHtml` replaces the default footer (marketing emails pass the CASL footer). */
export function frame(locale: Locale, title: string, inner: string, footerHtml?: string, preheader?: string): string {
  return layout({
    locale,
    title,
    preheader,
    body: `${h1(title)}<div style="font-family:${SANS};font-size:15px;line-height:1.7;color:${C.soft};">${inner}</div>`,
    footer: footerHtml ?? transactionalFooter(locale).html,
  });
}

// ---------------------------------------------------------------------------
// Data resolution
// ---------------------------------------------------------------------------

export type OrderEmailData = {
  reference: string;
  locale: Locale;
  contactEmail: string;
  contactName: string | null;
  items: unknown;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  shippingJson: unknown;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  /** Promotion code typed at checkout (display only). */
  promoCode?: string | null;
};

type ProductInfo = {
  nameEn: string;
  nameFr: string;
  image: string | null;
  supplierSku: string | null;
  supplierUrl: string | null;
  shippingNote: string | null;
};

async function productInfo(slugs: string[]): Promise<Map<string, ProductInfo>> {
  const unique = [...new Set(slugs)];
  if (!unique.length) return new Map();
  try {
    const rows = await prisma.product.findMany({
      where: { slug: { in: unique } },
      select: { slug: true, nameEn: true, nameFr: true, images: true, supplierSku: true, supplierUrl: true, shippingNote: true },
    });
    return new Map(
      rows.map((r) => [
        r.slug,
        {
          nameEn: r.nameEn,
          nameFr: r.nameFr,
          image: Array.isArray(r.images) ? ((r.images as string[])[0] ?? null) : null,
          supplierSku: r.supplierSku,
          supplierUrl: r.supplierUrl,
          shippingNote: r.shippingNote,
        },
      ]),
    );
  } catch (err) {
    console.error("[email] product lookup failed", err);
    return new Map();
  }
}

function allSlugs(items: ReturnType<typeof orderItems>): string[] {
  return items.flatMap((i) => [i.slug, ...(SET_CONTENTS[i.slug] ?? []).map((c) => c.slug)]);
}

function itemViews(d: OrderEmailData, products: Map<string, ProductInfo>): ItemView[] {
  const isFr = d.locale === "fr";
  return orderItems(d.items).map((i) => ({
    slug: i.slug,
    name: isFr ? i.nameFr : i.nameEn,
    options: Object.values((isFr ? i.options : i.optionsEn) ?? {}),
    qty: i.qty,
    unitCents: i.priceCents,
    image: products.get(i.slug)?.image ?? null,
    components: (SET_CONTENTS[i.slug] ?? []).flatMap((c) => {
      const p = products.get(c.slug);
      return p ? [{ slug: c.slug, name: isFr ? p.nameFr : p.nameEn, qty: c.qty, image: p.image }] : [];
    }),
  }));
}

/** Item rows (names, options, photos, set contents) for an order's items, in the given language. */
export async function orderItemViews(items: ReturnType<typeof orderItems>, locale: Locale): Promise<ItemView[]> {
  const products = await productInfo(allSlugs(items));
  return itemViews({ locale, items } as OrderEmailData, products);
}

/** Address lines for display: name, street, "City, QC  H2X 1Y4", Canada (+ phone for the owner). */
function addressLines(raw: unknown, withPhone: boolean): string[] {
  const s = raw as ShippingAddress | null | undefined;
  if (!s?.address) return [];
  const a = s.address;
  const country = a.country === "CA" ? "Canada" : a.country;
  return [s.name, a.line1, a.line2, [[a.city, a.state].filter(Boolean).join(", "), a.postal_code].filter(Boolean).join("  "), country, withPhone ? s.phone : null]
    .filter((x): x is string => Boolean(x && String(x).trim()))
    .map(String);
}

async function orderRow(reference: string) {
  try {
    return await prisma.order.findUnique({
      where: { reference },
      include: { customer: true, drop: true, loyaltyEntries: { where: { reason: "ORDER_CREDIT" } } },
    });
  } catch (err) {
    console.error("[email] order lookup failed", err);
    return null;
  }
}

async function buildOrderView(d: OrderEmailData): Promise<{ view: OrderView; row: Awaited<ReturnType<typeof orderRow>>; products: Map<string, ProductInfo> }> {
  const items = orderItems(d.items);
  const [products, row] = await Promise.all([productInfo(allSlugs(items)), orderRow(d.reference)]);
  const discountCents = row?.discountCents ?? 0;
  let loyalty: LoyaltyView = null;
  if (row?.customer?.userId) {
    loyalty = {
      kind: "member",
      earned: row.loyaltyEntries[0]?.points ?? 0,
      balance: row.customer.points,
      tier: tierFor(row.customer.lifetimeSpendCents).id,
    };
  } else if (row) {
    // Guest: orders with this email attach to the account on sign-up and are credited then.
    loyalty = { kind: "guest", points: pointsFor(merchandiseCents(d.subtotalCents, discountCents), TIERS[0]) };
  }
  const view: OrderView = {
    locale: d.locale,
    reference: d.reference,
    placedAt: row?.createdAt ?? new Date(),
    name: d.contactName,
    email: d.contactEmail,
    items: itemViews(d, products),
    subtotalCents: d.subtotalCents,
    discountCents,
    promoCode: d.promoCode ?? null,
    shippingCents: d.shippingCents,
    totalCents: d.totalCents,
    address: addressLines(d.shippingJson, false),
    pickup: row?.pickup ?? false,
    convoy: row?.drop
      ? {
          code: row.drop.code,
          ordersOn: row.drop.ordersOn,
          deliveryFrom: deliveryWindow(row.drop.ordersOn).from,
          deliveryTo: deliveryWindow(row.drop.ordersOn).to,
        }
      : null,
    loyalty,
    trackingNumber: d.trackingNumber ?? null,
    trackingUrl: d.trackingUrl ?? null,
  };
  return { view, row, products };
}

// ---------------------------------------------------------------------------
// Order emails (customer)
// ---------------------------------------------------------------------------

export async function sendOrderConfirmation(d: OrderEmailData): Promise<void> {
  const { view } = await buildOrderView(d);
  const m = renderOrderConfirmation(view);
  await sendEmail({ to: d.contactEmail, subject: m.subject, html: m.html, text: m.text, replyTo: BRAND.email });
}

/** Tags that say nothing about what a product is for. */
const GENERIC_TAGS = new Set(["new", "gift", "essentials", "sets", "limited", "christmas", "hygiene", UNLISTED_TAG]);

/** Up to three active products that share a purpose tag with what was ordered, sets first. */
async function relatedProducts(d: OrderEmailData): Promise<CardProduct[]> {
  try {
    const bought = new Set(allSlugs(orderItems(d.items)));
    const rows = await prisma.product.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
    const want = new Set(rows.filter((r) => bought.has(r.slug)).flatMap((r) => r.tags.filter((t) => !GENERIC_TAGS.has(t))));
    if (!want.size) return [];
    return rows
      .filter((r) => !bought.has(r.slug) && !isRetired(r.slug) && !r.tags.includes(UNLISTED_TAG) && r.tags.some((t) => want.has(t)))
      .sort((a, b) => Number(b.tags.includes(SET_TAG)) - Number(a.tags.includes(SET_TAG)) || b.priceCents - a.priceCents)
      .slice(0, 3)
      .map((r) => ({
        slug: r.slug,
        name: d.locale === "fr" ? r.nameFr : r.nameEn,
        priceCents: r.priceCents,
        compareAtCents: r.compareAtCents,
        image: Array.isArray(r.images) ? ((r.images as string[])[0] ?? null) : null,
        isSet: r.tags.includes(SET_TAG),
      }));
  } catch (err) {
    console.error("[email] related products lookup failed", err);
    return [];
  }
}

/** The shipping notice, with suggestions only when the CASL mailing address is configured. */
export async function shippingNoticeEmail(d: OrderEmailData) {
  const { view } = await buildOrderView(d);
  const address = mailingAddress();
  const products = address ? await relatedProducts(d) : [];
  return renderShipped(view, address && products.length ? { products, promo: promoToMention(d.locale), mailingAddress: address } : null);
}

export async function sendShippingNotice(d: OrderEmailData): Promise<void> {
  const m = await shippingNoticeEmail(d);
  await sendEmail({ to: d.contactEmail, subject: m.subject, html: m.html, text: m.text, replyTo: BRAND.email });
}

// ---------------------------------------------------------------------------
// Owner notifications
// ---------------------------------------------------------------------------

export async function sendOwnerOrderNotice(d: OrderEmailData): Promise<void> {
  const to = ownerNotifyAddresses();
  if (!to.length) return;
  const items = orderItems(d.items);
  const [products, row] = await Promise.all([productInfo(allSlugs(items)), orderRow(d.reference)]);
  const view: OwnerOrderView = {
    reference: d.reference,
    placedAt: row?.createdAt ?? new Date(),
    name: d.contactName,
    email: d.contactEmail,
    locale: d.locale,
    items: items.map((i) => {
      const p = products.get(i.slug);
      return {
        name: i.nameEn,
        options: Object.values(i.optionsEn ?? {}),
        qty: i.qty,
        unitCents: i.priceCents,
        sku: p?.supplierSku ?? null,
        note: p?.shippingNote ?? null,
        url: p?.supplierUrl ?? null,
        components: (SET_CONTENTS[i.slug] ?? []).map((c) => ({
          name: products.get(c.slug)?.nameEn ?? c.slug,
          qty: c.qty,
          variant: c.variant,
        })),
      };
    }),
    subtotalCents: d.subtotalCents,
    discountCents: row?.discountCents ?? 0,
    promoCode: d.promoCode ?? null,
    shippingCents: d.shippingCents,
    totalCents: d.totalCents,
    address: addressLines(d.shippingJson, true),
    member: Boolean(row?.customer?.userId),
    pointsEarned: row?.customer?.userId ? (row.loyaltyEntries[0]?.points ?? 0) : null,
  };
  const m = renderOwnerOrder(view);
  await sendEmail({ to, subject: m.subject, html: m.html, text: m.text, replyTo: d.contactEmail });
}

export async function sendContactForward(m: { name: string; email: string; message: string; locale: Locale }): Promise<void> {
  const to = ownerNotifyAddresses();
  if (!to.length) return;
  const subject = `Contact form · ${m.name}`;
  const inner = `
    ${card("From", `<p style="margin:0;font-size:14px;line-height:1.6;">${esc(m.name)}<br><a href="mailto:${esc(m.email)}" style="color:${C.terraDeep};">${esc(m.email)}</a><br>Locale: ${m.locale}</p>`)}
    ${card("Message", `<p style="margin:0;font-size:14px;line-height:1.6;white-space:pre-wrap;">${esc(m.message)}</p>`)}
    <p style="margin:0;font-size:13px;color:${C.faint};">Reply directly to this email to answer.</p>`;
  const text = [subject, "", `${m.name} <${m.email}> (${m.locale})`, "", m.message].join("\n");
  await sendEmail({ to, subject, html: frame("en", "New message", inner), text, replyTo: m.email });
}

// ---------------------------------------------------------------------------
// Accounts (customer)
// ---------------------------------------------------------------------------

export async function sendPasswordReset(to: string, locale: Locale, url: string): Promise<boolean> {
  const m = renderPasswordReset({ locale, url });
  return sendEmail({ to, subject: m.subject, html: m.html, text: m.text, replyTo: BRAND.email });
}

/** Sent once on registration (transactional: account created; no marketing codes). */
export async function sendAccountWelcome(
  to: string,
  locale: Locale,
  data: { name: string | null; creditedPoints: number; hasBirthday: boolean },
): Promise<boolean> {
  const m = renderAccountWelcome({ locale, ...data });
  return sendEmail({ to, subject: m.subject, html: m.html, text: m.text, replyTo: BRAND.email });
}

/** Sent when a member redeems points for a reward code (the code is also shown in /account). */
export async function sendReferralBonus(
  to: string,
  locale: Locale,
  data: { name: string | null; points: number; balance: number },
): Promise<boolean> {
  const m = renderReferralBonus({ locale, ...data });
  return sendEmail({ to, subject: m.subject, html: m.html, text: m.text, replyTo: BRAND.email });
}

export async function sendGiftCard(
  to: string,
  locale: Locale,
  data: { toName: string | null; fromName: string | null; message: string | null; balanceCents: number; code: string },
): Promise<boolean> {
  const m = renderGiftCard({ locale, ...data });
  return sendEmail({ to, subject: m.subject, html: m.html, text: m.text, replyTo: BRAND.email });
}

export async function sendGiftCardReceipt(
  to: string,
  locale: Locale,
  data: { name: string | null; toName: string | null; toEmail: string; amountCents: number; code: string; sendAt: Date | null },
): Promise<boolean> {
  const m = renderGiftCardReceipt({ locale, ...data });
  return sendEmail({ to, subject: m.subject, html: m.html, text: m.text, replyTo: BRAND.email });
}

export async function sendGiftCardBalance(to: string, locale: Locale, data: { code: string; balanceCents: number }): Promise<boolean> {
  const m = renderGiftCardBalance({ locale, ...data });
  return sendEmail({ to, subject: m.subject, html: m.html, text: m.text, replyTo: BRAND.email });
}

/** A short note, no code: the owner has no need for it in an inbox, and /admin/gift-cards shows it. */
export async function sendOwnerGiftCardNotice(i: { amountCents: number; buyerEmail: string | null; toEmail: string | null; sendAt: Date | null }): Promise<boolean> {
  const to = ownerNotifyAddresses();
  if (to.length === 0) return false;
  const amount = `$${(i.amountCents / 100).toFixed(2)}`;
  const subject = `Gift card sold: ${amount}`;
  const lines = [`Buyer: ${i.buyerEmail ?? "unknown"}`, `Goes to: ${i.toEmail ?? "the buyer"}`, `Send date: ${i.sendAt ? i.sendAt.toISOString().slice(0, 10) : "right away"}`];
  return sendEmail({ to, subject, html: frame("en", subject, lines.map((l) => `<p>${esc(l)}</p>`).join("")), text: lines.join("\n") });
}

/** The balance on a card could not be updated after a paid order: needs a human. */
export async function sendOwnerGiftCardProblem(reference: string): Promise<boolean> {
  const to = ownerNotifyAddresses();
  if (to.length === 0) return false;
  const subject = `Gift card problem on order ${reference.slice(-8).toUpperCase()}`;
  const text = "An order was paid with a gift card, but its balance could not be updated. Check the card in /admin/gift-cards against the order.";
  return sendEmail({ to, subject, html: frame("en", subject, `<p>${esc(text)}</p>`), text });
}

export async function sendRewardCode(
  to: string,
  locale: Locale,
  data: { name: string | null; code: string; amountOffCents: number; pointsSpent: number; balance: number },
): Promise<boolean> {
  const m = renderRewardCode({ locale, ...data });
  return sendEmail({ to, subject: m.subject, html: m.html, text: m.text, replyTo: BRAND.email });
}
