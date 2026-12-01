/**
 * Limited editions leave the shop on the date their copy promises, without anyone
 * having to remember it in /admin. Dates are Montréal midnight written as UTC.
 * After the date the product disappears from every grid, feed, sitemap and product
 * page, and checkout refuses it, exactly as if it had been switched off in /admin.
 * The database row stays active, so bringing one back is a one-line change here.
 */
export const RETIRE_AT: Record<string, string> = {
  // "Available until November 30."
  "set-sweater-weather": "2026-12-01T05:00:00Z",
  // Pumpkins: autumn decor, no reason to show them in December.
  "pumpkin-velvet-cushion-cover": "2026-12-01T05:00:00Z",
  "velvet-pumpkin-set": "2026-12-01T05:00:00Z",
  // "On sale until December 1."
  "set-fall-basket": "2026-12-02T05:00:00Z",
  // Christmas boxes: "On sale until December 20".
  "set-christmas-glow": "2026-12-21T05:00:00Z",
  "set-cozy-night": "2026-12-21T05:00:00Z",
  "set-for-mom": "2026-12-21T05:00:00Z",
  "set-first-glow": "2026-12-21T05:00:00Z",
  "set-silky-hair": "2026-12-21T05:00:00Z",
};

export function isRetired(slug: string, now: Date = new Date()): boolean {
  const at = RETIRE_AT[slug];
  return at != null && now.getTime() >= Date.parse(at);
}
