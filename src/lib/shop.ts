import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import { shippingCentsForTier, type Tier } from "./loyalty-rules";
import { applyBundle } from "./bundle";
import { NEW_YEAR_PICKS, VALENTINE_PICKS, SET_CONTENTS, SET_TAG } from "./sets";
import { isRetired } from "./retire";

export type ProductOptionValue = {
  value: string;
  labelFr: string;
  labelEn: string;
  /** Swatch colour shown in the pill (CSS colour). */
  hex?: string;
  /** One of the product's image URLs to show when this value is picked. */
  image?: string;
};
export type ProductOption = { nameFr: string; nameEn: string; values: ProductOptionValue[] };
/** Short muted supplier clip (Cloudinary mp4) + poster frame. */
export type ProductVideo = { mp4: string; poster: string };

export type ProductView = {
  slug: string;
  nameFr: string;
  nameEn: string;
  tagline: string | null;
  taglineFr: string | null;
  descriptionFr: string | null;
  descriptionEn: string | null;
  priceCents: number;
  compareAtCents: number | null;
  tags: string[];
  images: string[];
  videos: ProductVideo[];
  options: ProductOption[];
  active: boolean;
};

export const COLLECTIONS = ["devices", "christmas", "new-year", "valentines", "gifts", "sets", "hair", "nails", "body", "men", "cozy", "chantelle", "glow", "sculpt", "cool", "essentials", "the-ritual"] as const;
export type CollectionHandle = (typeof COLLECTIONS)[number];
export const UNLISTED_TAG = "chantelle";

export function isCollectionHandle(h: string): h is CollectionHandle {
  return (COLLECTIONS as readonly string[]).includes(h);
}

function toView(p: {
  slug: string;
  nameFr: string;
  nameEn: string;
  tagline: string | null;
  taglineFr: string | null;
  descriptionFr: string | null;
  descriptionEn: string | null;
  priceCents: number;
  compareAtCents: number | null;
  tags: string[];
  images: unknown;
  videos?: unknown;
  options: unknown;
  active: boolean;
}): ProductView {
  return {
    slug: p.slug,
    nameFr: p.nameFr,
    nameEn: p.nameEn,
    tagline: p.tagline,
    taglineFr: p.taglineFr,
    descriptionFr: p.descriptionFr,
    descriptionEn: p.descriptionEn,
    priceCents: p.priceCents,
    compareAtCents: p.compareAtCents,
    tags: p.tags ?? [],
    images: Array.isArray(p.images) ? (p.images as string[]) : [],
    videos: Array.isArray(p.videos)
      ? (p.videos as ProductVideo[]).filter((v) => v && typeof v.mp4 === "string" && typeof v.poster === "string")
      : [],
    options: Array.isArray(p.options) ? (p.options as ProductOption[]) : [],
    active: p.active,
  };
}

/**
 * Products whose only photos are supplier collages, model shots or a retail
 * box (photo audit, 2026-10-09). They stay purchasable at /shop/<slug> and in
 * search, but do not appear in the homepage or collection grids until they
 * have a real photo. Remove a slug the day its photo is fixed.
 */
export const GRID_HIDDEN = new Set([
  "nail-care-pen",
  "glass-nail-file",
  "nose-trimmer",
  "hair-towel-wrap",
  "hooded-sherpa-blanket",
  "pink-shell-makeup-pouch",
  "electric-foot-file",
  "heatless-curl-set",
  "usb-nail-lamp",
  "bristle-body-brush",
  "set-between-appointments",
  "set-pedi-night",
  "set-mani-pedi",
]);

/** The grid view of a list: everything that has a photo we would put our name on. */
export function gridReady(products: ProductView[]): ProductView[] {
  return products.filter((p) => !GRID_HIDDEN.has(p.slug));
}

/** Invalidated by every /admin product edit. */
export const CATALOG_TAG = "catalog";

/**
 * The whole active catalogue, read from the database once a day and then served
 * from Vercel's Data Cache. The layout's locale cookie makes every page dynamic, so
 * this is the one place that can stop visits (and crawlers) from reading the database:
 * on Neon's free plan any query keeps the compute awake for 5 minutes, which used up
 * the 100 CU-hours in October and took the shop down. It also means a shop already
 * cached keeps showing its products if the database stops answering.
 *
 * The commit in the key makes each deploy start from what its seed wrote. Prices at
 * checkout never come from here: validateCart reads the database.
 */
const catalog = unstable_cache(
  async () => {
    const rows = await prisma.product.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
    return rows.map(toView);
  },
  ["catalog", process.env.VERCEL_GIT_COMMIT_SHA ?? "local"],
  { revalidate: 86400, tags: [CATALOG_TAG] },
);

export async function listProducts(collection?: CollectionHandle): Promise<ProductView[]> {
  const products = (await catalog()).filter((p) => !isRetired(p.slug));
  // Unlisted pieces are reached from their own collection only: never in the shop, feeds, sitemap or llms.txt.
  const listed = products.filter((p) => !p.tags.includes(UNLISTED_TAG));
  if (!collection) return listed;
  // "the-ritual" = every single product (bundles excluded); the others are tag-based.
  if (collection === "the-ritual") return listed.filter((p) => !p.tags.includes(SET_TAG));
  if (collection === "new-year") return NEW_YEAR_PICKS.flatMap((slug) => products.filter((p) => p.slug === slug));
  if (collection === "valentines") return VALENTINE_PICKS.flatMap((slug) => products.filter((p) => p.slug === slug));
  // "gifts" reads the singular "gift" tag used on products.
  const tag = collection === "gifts" ? "gift" : collection;
  return products.filter((p) => p.tags.includes(tag));
}

export async function getProduct(slug: string): Promise<ProductView | null> {
  return isRetired(slug) ? null : ((await catalog()).find((p) => p.slug === slug) ?? null);
}

export type SetComponentView = {
  slug: string;
  nameEn: string;
  nameFr: string;
  image: string | null;
  qty: number;
};

/** Components of a set (contents order) for the "What's inside" grid. Empty for non-sets. */
export async function getSetComponents(slug: string): Promise<SetComponentView[]> {
  const contents = SET_CONTENTS[slug];
  if (!contents?.length) return [];
  const products = await catalog();
  return contents.flatMap((c) => {
    const r = products.find((x) => x.slug === c.slug);
    if (!r) return [];
    return [{ slug: r.slug, nameEn: r.nameEn, nameFr: r.nameFr, image: r.images[0] ?? null, qty: c.qty }];
  });
}

export type FulfilmentNote = { isSet: boolean; note: string | null; supplierUrl: string | null };

/**
 * How to order each item from its supplier: slug → set recipe or exact option (shippingNote) and listing link.
 * Owner-facing only.
 */
export async function fulfilmentNotes(slugs: string[]): Promise<Map<string, FulfilmentNote>> {
  const unique = [...new Set(slugs)];
  if (!unique.length) return new Map();
  const rows = await prisma.product.findMany({
    where: { slug: { in: unique } },
    select: { slug: true, tags: true, shippingNote: true, supplierUrl: true },
  });
  return new Map(
    rows.map((r) => {
      const isSet = r.tags.includes(SET_TAG);
      const note = r.shippingNote || (isSet ? "Set: see /admin/products for its contents." : null);
      return [r.slug, { isSet, note, supplierUrl: r.supplierUrl }];
    }),
  );
}

export type CartLineInput = { slug: string; qty: number; selected: Record<string, string> };

export type ValidatedLine = {
  productId: string;
  slug: string;
  nameFr: string;
  nameEn: string;
  priceCents: number;
  qty: number;
  options: Record<string, string>; // nameFr -> labelFr
  optionsEn: Record<string, string>; // nameEn -> labelEn
};

/**
 * Validate a client cart against the DB. Throws on any invalid line.
 * `tier` = the signed-in member's Glow Club tier, resolved server-side from the
 * session (never from the client); it lowers the free-shipping threshold.
 */
export async function validateCart(
  lines: CartLineInput[],
  opts: { tier?: Tier | null } = {},
): Promise<{
  lines: ValidatedLine[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  /** Build-your-own-set tier applied to the single items (0 = none). */
  bundlePercent: number;
  bundleSavingCents: number;
}> {
  if (!lines.length) throw new Error("EMPTY_CART");
  const slugs = [...new Set(lines.map((l) => l.slug))];
  const products = await prisma.product.findMany({ where: { slug: { in: slugs }, active: true } });
  const bySlug = new Map(products.map((p) => [p.slug, p]));

  const out: ValidatedLine[] = [];
  for (const line of lines) {
    const p = bySlug.get(line.slug);
    if (!p || isRetired(p.slug)) throw new Error("PRODUCT_UNAVAILABLE");
    const qty = Math.max(1, Math.min(10, Math.round(line.qty)));
    const opts = Array.isArray(p.options) ? (p.options as ProductOption[]) : [];

    const options: Record<string, string> = {};
    const optionsEn: Record<string, string> = {};
    for (const opt of opts) {
      const chosen = line.selected?.[opt.nameEn];
      const match = opt.values.find((v) => v.value === chosen);
      if (!match) throw new Error("OPTION_REQUIRED");
      options[opt.nameFr] = match.labelFr;
      optionsEn[opt.nameEn] = match.labelEn;
    }

    out.push({
      productId: p.id,
      slug: p.slug,
      nameFr: p.nameFr,
      nameEn: p.nameEn,
      priceCents: p.priceCents,
      qty,
      options,
      optionsEn,
    });
  }

  // Build-your-own-set tiers (src/lib/bundle.ts): unit prices below are what is charged.
  const bundle = applyBundle(out);
  const subtotalCents = bundle.lines.reduce((s, l) => s + l.priceCents * l.qty, 0);
  const shippingCents = shippingCentsForTier(subtotalCents, opts.tier ?? null);
  return {
    lines: bundle.lines,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    bundlePercent: bundle.percent,
    bundleSavingCents: bundle.savingCents,
  };
}

export async function getOrderByReference(reference: string) {
  return prisma.order.findUnique({ where: { reference } });
}

export type OrderItem = {
  productId: string;
  slug: string;
  nameFr: string;
  nameEn: string;
  priceCents: number;
  qty: number;
  options?: Record<string, string>;
  optionsEn?: Record<string, string>;
  /** Cart selection (option nameEn -> value); lets /cart?restore= rebuild the line. */
  selected?: Record<string, string>;
  /** Gift with purchase: shipped, shown at $0, never restored into a cart. */
  gift?: boolean;
};

export function orderItems(raw: unknown): OrderItem[] {
  return Array.isArray(raw) ? (raw as OrderItem[]) : [];
}

export type ShippingAddress = {
  name?: string | null;
  phone?: string | null;
  address?: {
    line1?: string | null;
    line2?: string | null;
    city?: string | null;
    state?: string | null;
    postal_code?: string | null;
    country?: string | null;
  } | null;
};

export function shippingLines(raw: unknown): string[] {
  const s = raw as ShippingAddress | null | undefined;
  if (!s?.address) return [];
  const a = s.address;
  return [
    s.name,
    a.line1,
    a.line2,
    [a.city, a.state, a.postal_code].filter(Boolean).join(", "),
    a.country,
    s.phone,
  ]
    .filter((x): x is string => Boolean(x))
    .map(String);
}

/**
 * Cart lines rebuilt from an UNPAID order (reminder email link), at today's
 * prices and with today's product data. Paid / refunded orders and lines whose
 * product or option no longer exists are skipped.
 */
export async function restoreCartLines(reference: string) {
  const order = await prisma.order.findUnique({ where: { reference } });
  if (!order || (order.status !== "PENDING" && order.status !== "CANCELLED")) return null;
  const lines = orderItems(order.items).filter((l) => !l.gift);
  const products = await prisma.product.findMany({ where: { slug: { in: lines.map((l) => l.slug) }, active: true } });
  const out = [];
  for (const l of lines) {
    const p = products.find((x) => x.slug === l.slug);
    if (!p || isRetired(p.slug)) continue;
    const opts = Array.isArray(p.options) ? (p.options as ProductOption[]) : [];
    const selected = l.selected ?? {};
    const optionLabelsFr: Record<string, string> = {};
    const optionLabelsEn: Record<string, string> = {};
    let ok = true;
    for (const o of opts) {
      const v = o.values.find((x) => x.value === selected[o.nameEn]);
      if (!v) {
        ok = false;
        break;
      }
      optionLabelsFr[o.nameFr] = v.labelFr;
      optionLabelsEn[o.nameEn] = v.labelEn;
    }
    if (!ok) continue;
    const images = Array.isArray(p.images) ? (p.images as string[]) : [];
    out.push({
      slug: p.slug,
      qty: Math.max(1, Math.min(10, l.qty)),
      selected,
      nameFr: p.nameFr,
      nameEn: p.nameEn,
      priceCents: p.priceCents,
      image: images[0] ?? null,
      tags: p.tags,
      optionLabelsFr,
      optionLabelsEn,
    });
  }
  return out.length ? out : null;
}
