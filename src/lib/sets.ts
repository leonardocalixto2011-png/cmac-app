/**
 * Curated bundle "Sets". Pure data (no "@/" imports) so `prisma/seed.ts` can
 * import it too. A set is a normal Product row tagged "sets" with no options;
 * this file only records what goes inside each one and which CJ variant the
 * owner orders for fulfilment. Copy lives in the seed / DB (bilingual).
 */

export const SET_TAG = "sets";

export type SetComponent = {
  slug: string;
  qty: number;
  /** CJ variant(s) to order, e.g. "Pink = CJMJ198034901AZ". Owner-facing only. */
  variant: string;
};

export const SET_CONTENTS: Record<string, SetComponent[]> = {
  "set-full-ritual": [
    { slug: "led-red-light-mask", qty: 1, variant: 'Set = CJPF205440201AZ (ask CJ to remove the "original liquid")' },
    { slug: "microcurrent-facial-lift-device", qty: 1, variant: "Pink = CJPF104709101AZ" },
    { slug: "facial-ice-roller", qty: 1, variant: "Pink = CJMJ198034901AZ" },
    { slug: "spa-headband", qty: 1, variant: "Beige = CJHL133914107GT" },
    { slug: "satin-beauty-sleep-set", qty: 1, variant: "Champagne = CJCS148046301AZ (Shipping From: China, not US)" },
  ],
  "set-7am-reset": [
    { slug: "facial-ice-roller", qty: 1, variant: "Pink = CJMJ198034901AZ" },
    { slug: "under-eye-glow-wand", qty: 1, variant: "Rose gold (English) = CJYD202121801AZ" },
    { slug: "spa-headband", qty: 1, variant: "Pink = CJHL133914102BY" },
    { slug: "satin-scrunchie", qty: 1, variant: "Champagne = CJTF106711602BY" },
    { slug: "reusable-cleansing-puff", qty: 1, variant: "CJPF101912105EV (pick a pink swatch)" },
  ],
  "set-midnight-glow": [
    { slug: "sonic-silicone-cleansing-brush", qty: 1, variant: "Pink-USB = CJPF103247301AZ (never Pink Set)" },
    { slug: "led-red-light-mask", qty: 1, variant: 'Set = CJPF205440201AZ (ask CJ to remove the "original liquid")' },
    { slug: "satin-beauty-sleep-set", qty: 1, variant: "Champagne = CJCS148046301AZ (Shipping From: China, not US)" },
  ],
  "set-sweater-weather": [
    { slug: "led-red-light-mask", qty: 1, variant: 'Set = CJPF205440201AZ (ask CJ to remove the "original liquid")' },
    { slug: "electric-scalp-massager", qty: 1, variant: "White = CJST110710401AZ" },
    { slug: "satin-sleep-mask", qty: 1, variant: "Light Gray = CJYD198717802BY" },
    { slug: "spa-headband", qty: 1, variant: "Beige = CJHL133914107GT" },
    { slug: "cozy-fleece-socks", qty: 1, variant: "Beige = CJWZ191410903CX" },
  ],
  "set-pink-pop": [
    { slug: "under-eye-glow-wand", qty: 1, variant: "PINK PICK: Rose gold (English) = CJYD202121801AZ (no true pink; rose gold is the pink option)" },
    { slug: "sonic-silicone-cleansing-brush", qty: 1, variant: "PINK: Pink-USB = CJPF103247301AZ" },
    { slug: "facial-ice-roller", qty: 1, variant: "PINK: Pink = CJMJ198034901AZ" },
    { slug: "spa-headband", qty: 1, variant: "PINK: Pink = CJHL133914102BY" },
    { slug: "satin-scrunchie", qty: 1, variant: "PINK: Pink = CJTF106711601AZ" },
    { slug: "pink-shell-makeup-pouch", qty: 1, variant: "PINK: Rose Pink = CJYD191668204DW (holds the set)" },
  ],
  "set-carry-on-glow": [
    { slug: "under-eye-glow-wand", qty: 1, variant: "Rose gold (English) = CJYD202121801AZ" },
    { slug: "satin-sleep-mask", qty: 1, variant: "Black = CJYD198717805EV" },
    { slug: "spa-headband", qty: 1, variant: "Beige = CJHL133914107GT" },
    { slug: "travel-makeup-organizer", qty: 1, variant: "Rose Pink = CJYD185535502BY (holds the set)" },
    { slug: "satin-scrunchie", qty: 1, variant: "Champagne = CJTF106711602BY" },
  ],
  "set-bestie-duo": [
    { slug: "facial-ice-roller", qty: 2, variant: "1× Pink = CJMJ198034901AZ + 1× Purple = CJMJ198034904DW" },
    { slug: "spa-headband", qty: 2, variant: "1× Pink = CJHL133914102BY + 1× Beige = CJHL133914107GT" },
    { slug: "satin-scrunchie", qty: 2, variant: "1× Pink = CJTF106711601AZ + 1× Purple = CJTF106711607GT (one per roller colour)" },
  ],
  "set-between-appointments": [
    { slug: "nail-care-pen", qty: 1, variant: "Pink (USB) = CJYD161928501AZ" },
    { slug: "rose-gold-manicure-kit", qty: 1, variant: "Rose Gold, Style C = CJJT100243006FU" },
    { slug: "gel-manicure-gloves", qty: 1, variant: "Rose Red = CJMJ118758902BY" },
  ],
  "set-pedi-night": [
    { slug: "electric-foot-file", qty: 1, variant: "Pink, outlet No (USB) = CJYD196463901AZ" },
    { slug: "cozy-fleece-socks", qty: 1, variant: "Beige = CJWZ191410903CX (matches the photo)" },
    { slug: "spa-headband", qty: 1, variant: "Pink = CJHL133914102BY" },
    { slug: "satin-scrunchie", qty: 1, variant: "Pink = CJTF106711601AZ" },
  ],
  "set-mani-pedi": [
    { slug: "nail-care-pen", qty: 1, variant: "Pink (USB) = CJYD161928501AZ" },
    { slug: "rose-gold-manicure-kit", qty: 1, variant: "Rose Gold, Style C = CJJT100243006FU" },
    { slug: "gel-manicure-gloves", qty: 1, variant: "White = CJMJ118758906FU" },
    { slug: "electric-foot-file", qty: 1, variant: "Pink, outlet No (USB) = CJYD196463901AZ" },
    { slug: "cozy-fleece-socks", qty: 1, variant: "Beige = CJWZ191410903CX (matches the photo)" },
  ],
  "set-fall-basket": [
    { slug: "travel-makeup-organizer", qty: 1, variant: "Caramel Mocha = CJYD185535503CX (holds the basket)" },
    { slug: "cozy-fleece-socks", qty: 1, variant: "Coffee = CJWZ191410905EV" },
    { slug: "satin-sleep-mask", qty: 1, variant: "Light Gray = CJYD198717802BY" },
    { slug: "spa-headband", qty: 1, variant: "Beige = CJHL133914107GT" },
    { slug: "satin-scrunchie", qty: 1, variant: "Champagne = CJTF106711602BY" },
    { slug: "reusable-cleansing-puff", qty: 1, variant: "CJPF101912105EV (pick a neutral swatch)" },
  ],
  // ---- Christmas 2026 (on sale now: order by late November for delivery before the 24th) ----
  "set-christmas-glow": [
    { slug: "led-red-light-mask", qty: 1, variant: 'Set = CJPF205440201AZ (ask CJ to remove the "original liquid")' },
    { slug: "satin-sleep-mask", qty: 1, variant: "Light Gray = CJYD198717802BY" },
    { slug: "spa-headband", qty: 1, variant: "Beige = CJHL133914107GT" },
    { slug: "satin-scrunchie", qty: 1, variant: "Champagne = CJTF106711602BY" },
  ],
  "set-cozy-night": [
    { slug: "facial-ice-roller", qty: 1, variant: "Pink = CJMJ198034901AZ" },
    { slug: "satin-sleep-mask", qty: 1, variant: "Light Gray = CJYD198717802BY" },
    { slug: "cozy-fleece-socks", qty: 1, variant: "Beige = CJWZ191410903CX" },
    { slug: "satin-scrunchie", qty: 1, variant: "Champagne = CJTF106711602BY" },
    { slug: "reusable-cleansing-puff", qty: 1, variant: "CJPF101912105EV (pick a pink swatch)" },
  ],
  "set-for-mom": [
    { slug: "microcurrent-facial-lift-device", qty: 1, variant: "Pink = CJPF104709101AZ" },
    { slug: "facial-ice-roller", qty: 1, variant: "Pink = CJMJ198034901AZ" },
    { slug: "satin-pillowcase", qty: 1, variant: "Champagne 20X29inches 1PC = CJJJJFZT00222-Champagne-20X29inches-1PC" },
    { slug: "spa-headband", qty: 1, variant: "Beige = CJHL133914107GT" },
  ],
  "set-first-glow": [
    { slug: "sonic-silicone-cleansing-brush", qty: 1, variant: "Pink-USB = CJPF103247301AZ (never Pink Set)" },
    { slug: "reusable-cleansing-puff", qty: 1, variant: "CJPF101912105EV (pick a pink swatch)" },
    { slug: "satin-sleep-mask", qty: 1, variant: "Light Gray = CJYD198717802BY" },
    { slug: "spa-headband", qty: 1, variant: "Beige = CJHL133914107GT" },
    { slug: "satin-scrunchie", qty: 1, variant: "Champagne = CJTF106711602BY" },
  ],
  "set-silky-hair": [
    { slug: "satin-pillowcase", qty: 1, variant: "Champagne 20X29inches 1PC = CJJJJFZT00222-Champagne-20X29inches-1PC" },
    { slug: "electric-scalp-massager", qty: 1, variant: "White = CJST110710401AZ" },
    { slug: "satin-scrunchie", qty: 1, variant: "Champagne = CJTF106711602BY" },
    { slug: "spa-headband", qty: 1, variant: "Beige = CJHL133914107GT" },
  ],
};

/** The Christmas boxes, in the order the Christmas guide shows them. */
export const CHRISTMAS_SETS = ["set-christmas-glow", "set-for-mom", "set-cozy-night", "set-first-glow", "set-silky-hair"] as const;

/**
 * The January page, in order. By then people shop for themselves, with Christmas money.
 * Only products with a photo that passes gridReady, or they vanish from the page.
 */
export const NEW_YEAR_PICKS = [
  "set-7am-reset",
  "set-midnight-glow",
  "led-red-light-mask",
  "sonic-silicone-cleansing-brush",
  "electric-scalp-massager",
  "satin-beauty-sleep-set",
  "electric-makeup-brush-cleaner",
  "gel-manicure-gloves",
] as const;

/**
 * The Valentine page, in order: things you give a partner or a friend, no shade to guess.
 * Only products with a photo that passes gridReady.
 */
export const VALENTINE_PICKS = [
  "set-bestie-duo",
  "set-midnight-glow",
  "satin-beauty-sleep-set",
  "led-red-light-mask",
  "set-pink-pop",
  "under-eye-glow-wand",
  "electric-scalp-massager",
  "set-full-ritual",
] as const;

/** The three sets on the homepage, in order. */
export const HOME_SETS = ["set-christmas-glow", "set-full-ritual", "set-midnight-glow"] as const;

/**
 * The eight single products on the homepage, in order: the ones whose photos
 * carry the brand today (clean packshots on the cream). Everything else stays
 * in /shop. Revisit when new photos land.
 */
export const HOME_PICKS = [
  "led-red-light-mask",
  "sonic-silicone-cleansing-brush",
  "under-eye-glow-wand",
  "electric-makeup-brush-cleaner",
  "ems-sculpting-v-roller",
  "electric-scalp-massager",
  "satin-beauty-sleep-set",
  "gel-manicure-gloves",
] as const;

export function isSetSlug(slug: string): boolean {
  return slug in SET_CONTENTS;
}
