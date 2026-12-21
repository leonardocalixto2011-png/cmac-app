import { describe, expect, it } from "vitest";
import { holidayCutoff } from "@/lib/brand";
import { activePromo, PROMOS } from "@/lib/promos";
import { CHRISTMAS, christmasOrderDay, christmasPhase } from "@/lib/season";
import { GRID_HIDDEN } from "@/lib/shop";
import { NEW_YEAR_PICKS, VALENTINE_PICKS } from "@/lib/sets";

describe("christmasPhase", () => {
  it("stays off for Halloween and switches on at midnight in Montréal", () => {
    expect(christmasPhase(new Date("2026-11-01T03:59:00Z"))).toBeNull();
    expect(christmasPhase(new Date(CHRISTMAS.startsAt))).toBe("order");
  });

  it("still takes orders for Christmas on the last day, then says it can't promise", () => {
    expect(christmasPhase(new Date(2026, 11, 3, 18))).toBe("order");
    expect(christmasPhase(new Date(2026, 11, 4, 1))).toBe("late");
  });

  it("switches off the day after Christmas", () => {
    expect(christmasPhase(new Date("2026-12-25T23:00:00Z"))).toBe("late");
    expect(christmasPhase(new Date(CHRISTMAS.endsAt))).toBeNull();
  });
});

describe("the order date", () => {
  it("names the day the campaign bars name", () => {
    expect(christmasOrderDay("en", new Date("2026-11-02T12:00:00Z"))).toBe("December 3");
    expect(christmasOrderDay("fr", new Date("2026-11-02T12:00:00Z"))).toBe("3 décembre");
  });

  it("counts until the end of that day", () => {
    expect(holidayCutoff(new Date(2026, 11, 3, 23, 30))).not.toBeNull();
    expect(holidayCutoff(new Date(2026, 11, 4, 0, 30))).toBeNull();
  });
});

describe("the campaign bar through the season", () => {
  const at = (iso: string) => activePromo(new Date(iso))?.id;

  it("always says something true about delivery", () => {
    expect(at("2026-11-02T12:00:00Z")).toBe("christmas-order-by-2026");
    expect(at("2026-11-21T12:00:00Z")).toBe("black-friday-week-2026");
    expect(at("2026-11-28T12:00:00Z")).toBe("black-friday-2026");
    expect(at("2026-12-03T12:00:00Z")).toBe("christmas-last-days-2026");
    expect(at("2026-12-10T12:00:00Z")).toBe("christmas-late-2026");
    expect(at("2026-12-27T12:00:00Z")).toBe("boxing-day-2026");
    expect(at("2027-01-10T12:00:00Z")).toBe("new-year-2027");
    expect(at("2027-01-20T12:00:00Z")).toBe("valentines-2027");
    expect(at("2027-02-01T12:00:00Z")).toBe("valentines-gift-card-2027");
  });

  it("sends the January bars to a page that has something on it", () => {
    expect(NEW_YEAR_PICKS.filter((slug) => GRID_HIDDEN.has(slug))).toEqual([]);
    expect(VALENTINE_PICKS.filter((slug) => GRID_HIDDEN.has(slug))).toEqual([]);
  });

  it("asks Stripe only for campaigns that have a code", () => {
    expect(PROMOS.filter((p) => p.code === null).every((p) => p.percentOff === 0)).toBe(true);
  });
});
