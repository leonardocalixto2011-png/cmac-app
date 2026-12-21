import type { Locale } from "@/i18n/messages";

/**
 * Seasonal campaigns. Each one switches itself on and off by date, so nothing
 * has to be remembered on the day: the bar appears at `startsAt`, shows the
 * real end date, and disappears at `endsAt`.
 *
 * Honesty rules baked in:
 * - A campaign always states what it gives and when it ends. No "today only"
 *   that runs for three weeks, no countdown that resets. A notice with no code gives
 *   nothing and so ends nothing: it shows the date that matters in its own text.
 * - Discounts happen through a Stripe promotion code the customer types at
 *   checkout. Listed prices never move, so no "was" price is ever invented
 *   (Competition Act, ordinary selling price).
 * - `code` must exist in Stripe before `startsAt`, or the bar promises
 *   something the checkout will refuse. The owner's list lives in
 *   cmac-store/marketing/plan-promos-2026.md.
 *
 * Dates are Montréal time (UTC−5 in winter), written as UTC on purpose.
 */
export type Promo = {
  id: string;
  /** Stripe promotion code, or null for an offer that needs no code (e.g. free shipping threshold). */
  code: string | null;
  /** What the code takes off the cart (whole cart: checkout uses ad-hoc prices, so Stripe can't restrict by product). */
  percentOff: number;
  startsAt: string;
  endsAt: string;
  /** Where the bar links. */
  href: string;
  en: { label: string; detail: string; cta: string };
  fr: { label: string; detail: string; cta: string };
};

export const PROMOS: Promo[] = [
  {
    // No code: the news here is the date. Black Friday week takes over on Nov 20.
    id: "christmas-order-by-2026",
    code: null,
    percentOff: 0,
    startsAt: "2026-11-01T04:00:00Z",
    endsAt: "2026-11-20T05:00:00Z",
    href: "/collections/christmas",
    en: { label: "Christmas 2026", detail: "Order by December 3 for delivery before Christmas", cta: "See the boxes" },
    fr: { label: "Noël 2026", detail: "Commandez d'ici le 3 décembre pour une livraison avant Noël", cta: "Voir les coffrets" },
  },
  {
    // A week, not a day: Black Friday itself (Nov 27) falls after the Christmas cutoff
    // (Dec 3, from a 2-3 week delivery), so a one-day sale would have discounted
    // exactly the orders that can no longer arrive in time. Starting Nov 20 gives a
    // week where the discount and a Christmas delivery overlap, and the bar says so.
    // Two entries, one code (kept from when the cutoff was Nov 26; both now say Christmas is OK). BF20 is created once in Stripe (ensureSeasonalCodes skips a code
    // that exists) and expires with the later entry, on Dec 2.
    id: "black-friday-week-2026",
    code: "BF20",
    percentOff: 20,
    startsAt: "2026-11-20T05:00:00Z",
    endsAt: "2026-11-27T05:00:00Z",
    href: "/collections/christmas",
    en: {
      label: "Black Friday week",
      detail: "20% off every gift set with code BF20. Order by Dec 3 for delivery before Christmas",
      cta: "See the sets",
    },
    fr: {
      label: "Semaine du Vendredi fou",
      detail: "20 % de rabais sur tous les coffrets avec le code BF20. Commandez avant le 3 décembre pour Noël",
      cta: "Voir les coffrets",
    },
  },
  {
    id: "black-friday-2026",
    code: "BF20",
    percentOff: 20,
    startsAt: "2026-11-27T05:00:00Z",
    endsAt: "2026-12-02T05:00:00Z",
    href: "/collections/christmas",
    en: {
      label: "Black Friday",
      detail: "20% off every gift set with code BF20, until Dec 1. Still in time for Christmas",
      cta: "See the sets",
    },
    fr: {
      label: "Vendredi fou",
      detail: "20 % de rabais sur tous les coffrets avec le code BF20, jusqu'au 1er décembre. Encore à temps pour Noël",
      cta: "Voir les coffrets",
    },
  },
  {
    // Nov 2026: the cutoff moved from Nov 26 to Dec 3 (first real order: 9 days door
    // to door), so BF20 ends before the cutoff and two days remain after it.
    id: "christmas-last-days-2026",
    code: null,
    percentOff: 0,
    startsAt: "2026-12-02T05:00:00Z",
    endsAt: "2026-12-04T05:00:00Z",
    href: "/collections/christmas",
    en: { label: "Last days for Christmas", detail: "Order by December 3 for delivery before Christmas", cta: "See the boxes" },
    fr: { label: "Derniers jours pour Noël", detail: "Commandez d'ici le 3 décembre pour une livraison avant Noël", cta: "Voir les coffrets" },
  },
  {
    // Still gift shoppers on the site, and we would rather say it than let them find out.
    // The card is what they can still give in time, so that's where the bar leads.
    id: "christmas-late-2026",
    code: null,
    percentOff: 0,
    startsAt: "2026-12-04T05:00:00Z",
    endsAt: "2026-12-26T05:00:00Z",
    href: "/gift-card",
    en: { label: "Christmas", detail: "Parcels may arrive after Christmas: delivery takes 2 to 3 weeks. A gift card arrives by email", cta: "See the gift card" },
    fr: { label: "Noël", detail: "Les colis pourraient arriver après Noël : la livraison prend 2 à 3 semaines. La carte-cadeau, elle, arrive par courriel", cta: "Voir la carte-cadeau" },
  },
  {
    id: "boxing-day-2026",
    code: "BOXING25",
    percentOff: 25,
    startsAt: "2026-12-26T05:00:00Z",
    endsAt: "2027-01-05T05:00:00Z",
    href: "/collections/new-year",
    en: {
      label: "Boxing Week",
      detail: "25% off sets, and the new-year restock starts here — code BOXING25",
      cta: "Shop the sale",
    },
    fr: {
      label: "Après-Noël",
      detail: "25 % de rabais sur les coffrets, et on repart l'année du bon pied — code BOXING25",
      cta: "Voir la vente",
    },
  },
  {
    // January is when people buy for themselves. Nothing off: the sale ended on the 4th.
    id: "new-year-2027",
    code: null,
    percentOff: 0,
    startsAt: "2027-01-05T05:00:00Z",
    endsAt: "2027-01-12T05:00:00Z",
    href: "/collections/new-year",
    en: { label: "New year", detail: "A short routine to start the year, done at home", cta: "See the routine" },
    fr: { label: "Nouvelle année", detail: "Une routine courte pour commencer l'année, à la maison", cta: "Voir la routine" },
  },
  {
    // Delivery is 2-3 weeks, so a parcel only makes Feb 14 if ordered by Jan 24.
    // The old Jan 28 start sold a promise the shipping could not keep.
    id: "valentines-2027",
    code: "BESTIE15",
    percentOff: 15,
    startsAt: "2027-01-12T05:00:00Z",
    endsAt: "2027-01-25T05:00:00Z",
    href: "/collections/valentines",
    en: { label: "Valentine's", detail: "15% off with code BESTIE15. Order by January 24 to have it by the 14th", cta: "Valentine's gifts" },
    fr: { label: "Saint-Valentin", detail: "15 % avec le code BESTIE15. Commandez d'ici le 24 janvier pour l'avoir le 14", cta: "Idées Saint-Valentin" },
  },
  {
    // Too late for a parcel: the gift card arrives by email, on the morning you choose.
    id: "valentines-gift-card-2027",
    code: null,
    percentOff: 0,
    startsAt: "2027-01-25T05:00:00Z",
    endsAt: "2027-02-15T05:00:00Z",
    href: "/gift-card",
    en: { label: "Valentine's", detail: "Too late for a parcel? The gift card arrives by email on the 14th", cta: "Gift card" },
    fr: { label: "Saint-Valentin", detail: "Trop tard pour un colis? La carte-cadeau arrive par courriel le 14 au matin", cta: "Carte-cadeau" },
  },
  {
    id: "mothers-day-2027",
    code: "MAMAN15",
    percentOff: 15,
    startsAt: "2027-04-26T04:00:00Z",
    endsAt: "2027-05-10T04:00:00Z",
    href: "/collections/gifts",
    en: { label: "Mother's Day", detail: "15% off gift sets with code MAMAN15 — order by April 30 to be on time", cta: "Gift guide" },
    fr: { label: "Fête des Mères", detail: "15 % sur les coffrets avec le code MAMAN15 — commandez d'ici le 30 avril pour être à temps", cta: "Idées cadeaux" },
  },
];

/** The campaign running at `now`, or null. Earliest end date wins when two overlap. */
export function activePromo(now: Date = new Date()): Promo | null {
  const live = PROMOS.filter((p) => {
    const start = Date.parse(p.startsAt);
    const end = Date.parse(p.endsAt);
    return Number.isFinite(start) && Number.isFinite(end) && end > start && now.getTime() >= start && now.getTime() < end;
  });
  return live.sort((a, b) => Date.parse(a.endsAt) - Date.parse(b.endsAt))[0] ?? null;
}

/**
 * A code worth telling a customer about: the one live now, or the next one starting
 * within `withinDays`. `endsLabel` is the last day of that code across all its entries.
 */
export function promoToMention(
  locale: Locale,
  now: Date = new Date(),
  withinDays = 14,
): { code: string; percentOff: number; startsLabel: string | null; endsLabel: string } | null {
  const t = now.getTime();
  const coded = PROMOS.filter((p) => p.code && Date.parse(p.endsAt) > t);
  const live = coded.find((p) => Date.parse(p.startsAt) <= t);
  const next = coded
    .filter((p) => Date.parse(p.startsAt) > t && Date.parse(p.startsAt) - t <= withinDays * 864e5)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0];
  const pick = live ?? next;
  if (!pick || !pick.code) return null;
  const last = coded.filter((p) => p.code === pick.code).sort((a, b) => Date.parse(b.endsAt) - Date.parse(a.endsAt))[0];
  const startsLabel = live
    ? null
    : new Date(Date.parse(pick.startsAt)).toLocaleDateString(locale === "fr" ? "fr-CA" : "en-CA", { month: "long", day: "numeric", timeZone: "America/Toronto" });
  return { code: pick.code, percentOff: pick.percentOff, startsLabel, endsLabel: promoEndLabel(last, locale) };
}

export function promoText(p: Promo, locale: Locale) {
  return locale === "fr" ? p.fr : p.en;
}

/** "until December 1" / "jusqu'au 1er décembre" — the bar always shows when it stops. */
export function promoEndLabel(p: Promo, locale: Locale): string {
  const end = new Date(Date.parse(p.endsAt) - 1);
  const date = end.toLocaleDateString(locale === "fr" ? "fr-CA" : "en-CA", { month: "long", day: "numeric" });
  return locale === "fr" ? `jusqu'au ${date}` : `until ${date}`;
}
