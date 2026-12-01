import { describe, expect, it } from "vitest";
import { RETIRE_AT, isRetired } from "@/lib/retire";

describe("limited editions retire on the date their copy promises", () => {
  it("keeps Sweater Weather through Nov 30 in Montréal, then retires it", () => {
    expect(isRetired("set-sweater-weather", new Date("2026-12-01T04:59:00Z"))).toBe(false);
    expect(isRetired("set-sweater-weather", new Date("2026-12-01T05:00:00Z"))).toBe(true);
  });
  it("keeps the Fall Basket through Dec 1", () => {
    expect(isRetired("set-fall-basket", new Date("2026-12-01T23:00:00Z"))).toBe(false);
    expect(isRetired("set-fall-basket", new Date("2026-12-02T06:00:00Z"))).toBe(true);
  });
  it("sells the Christmas boxes through Dec 20", () => {
    expect(isRetired("set-christmas-glow", new Date("2026-12-20T23:00:00Z"))).toBe(false);
    expect(isRetired("set-christmas-glow", new Date("2026-12-21T06:00:00Z"))).toBe(true);
  });
  it("never retires a product that has no date", () => {
    expect(isRetired("led-red-light-mask", new Date("2030-01-01T00:00:00Z"))).toBe(false);
  });
  it("only names real dates", () => {
    expect(Object.values(RETIRE_AT).every((d) => !Number.isNaN(Date.parse(d)))).toBe(true);
  });
});
