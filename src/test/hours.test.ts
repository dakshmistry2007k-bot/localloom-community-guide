import { describe, expect, it } from "vitest";
import { getOpenStatus, inSeason } from "@/lib/hours";
import { parseHoursInput } from "@/lib/hours-input";
import type { BusinessData } from "@/lib/types";

const TZ = "America/Toronto";
const base: BusinessData = { id: "b", name: "B", category: "food-drink", status: "open", hours: { fri: [["11:00", "01:00"]], sat: [["11:00", "01:00"]], sun: [["11:00", "22:00"]] } };
// 2026-11-28 is a Saturday. Toronto is UTC-5 in November.
const at = (local: string) => new Date(`${local}-05:00`);

describe("open status uses real time in the town's zone", () => {
  it("is open during listed hours", () => {
    expect(getOpenStatus(base, at("2026-11-28T15:00:00"), TZ).state).toBe("open");
  });
  it("stays open past midnight for overnight hours", () => {
    expect(getOpenStatus(base, at("2026-11-29T00:30:00"), TZ).state).toBe("closing_soon");
    expect(getOpenStatus(base, at("2026-11-29T00:10:00"), TZ).detail).toContain("1 am");
  });
  it("is closed after overnight hours end", () => {
    expect(getOpenStatus(base, at("2026-11-29T02:00:00"), TZ).state).toBe("closed");
  });
  it("says unknown when a day has no listed hours, never guesses", () => {
    expect(getOpenStatus(base, at("2026-11-25T12:00:00"), TZ).state).toBe("unknown");
    expect(getOpenStatus({ ...base, hours: null }, at("2026-11-28T12:00:00"), TZ).state).toBe("unknown");
  });
  it("applies holiday exceptions", () => {
    const b = { ...base, hours_exceptions: [{ date: "2026-11-28", closed: true, note: "Staff party" }] };
    const s = getOpenStatus(b, at("2026-11-28T15:00:00"), TZ);
    expect(s.state).toBe("closed");
    expect(s.label).toContain("Staff party");
  });
  it("is closed outside its season", () => {
    const b = { ...base, seasonal: { open_from: "04-15", open_to: "10-15" } };
    expect(getOpenStatus(b, at("2026-11-28T15:00:00"), TZ).state).toBe("out_of_season");
  });
  it("reports permanently closed businesses", () => {
    expect(getOpenStatus({ ...base, status: "closed" }, at("2026-11-28T15:00:00"), TZ).state).toBe("closed_permanently");
  });
  it("handles seasons that wrap the new year", () => {
    expect(inSeason("01-10", "12-01", "02-28")).toBe(true);
    expect(inSeason("06-10", "12-01", "02-28")).toBe(false);
  });
});

describe("owner hours input", () => {
  it("parses ranges, closed and unknown", () => {
    expect(parseHoursInput("9:00-17:00, 18:00-21:30")).toEqual([["09:00", "17:00"], ["18:00", "21:30"]]);
    expect(parseHoursInput("closed")).toEqual([]);
    expect(parseHoursInput("")).toBeNull();
    expect(parseHoursInput("noon till late")).toBe("invalid");
  });
});
