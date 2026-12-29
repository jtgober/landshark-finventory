import { describe, expect, it } from "vitest";
import { clubYearNow } from "../clubTime";
import { isInWindow, periodLabel, rangeWindow } from "../dateRange";

const d = (iso: string) => new Date(iso);
const week = (now: string, offset = 0) => {
  const { since, until } = rangeWindow("week", offset, d(now));
  return [since?.toISOString().slice(0, 10), until?.toISOString().slice(0, 10)];
};

describe("rangeWindow", () => {
  it("keeps the week open until midnight Sunday in summer (EDT)", () => {
    expect(week("2026-07-13T00:30:00Z")).toEqual(["2026-07-06", "2026-07-13"]); // Sun 8:30 pm
    expect(week("2026-07-13T03:59:59Z")).toEqual(["2026-07-06", "2026-07-13"]); // Sun 11:59 pm
    expect(week("2026-07-13T04:00:00Z")).toEqual(["2026-07-13", "2026-07-20"]); // Mon midnight
  });

  it("keeps the week open until midnight Sunday in winter (EST)", () => {
    expect(week("2026-12-28T04:59:59Z")).toEqual(["2026-12-21", "2026-12-28"]);
    expect(week("2026-12-28T05:00:00Z")).toEqual(["2026-12-28", "2027-01-04"]);
  });

  it("pages back whole weeks across a clock change", () => {
    expect(week("2026-03-10T12:00:00Z", -1)).toEqual(["2026-03-02", "2026-03-09"]);
  });

  it("rolls the month and year over at club midnight too", () => {
    const eve = d("2027-01-01T04:59:59Z");
    expect(rangeWindow("month", 0, eve)).toEqual({ since: d("2026-12-01"), until: d("2027-01-01") });
    expect(rangeWindow("month", -12, eve).since).toEqual(d("2025-12-01"));
    expect(rangeWindow("year", 0, eve)).toEqual({ since: d("2026-01-01") });
    expect(clubYearNow(eve)).toBe(2026);
    expect(clubYearNow(d("2027-01-01T05:00:00Z"))).toBe(2027);
  });

  it("covers a past calendar year", () => {
    expect(rangeWindow("2025")).toEqual({ since: d("2025-01-01"), until: d("2026-01-01") });
  });
});

describe("isInWindow", () => {
  it("includes Monday midnight through the last second of Sunday", () => {
    const w = rangeWindow("week", 0, d("2026-07-15T12:00:00Z"));
    expect(isInWindow(d("2026-07-12T23:59:59Z"), w)).toBe(false);
    expect(isInWindow(d("2026-07-13T00:00:00Z"), w)).toBe(true);
    expect(isInWindow(d("2026-07-19T23:59:59Z"), w)).toBe(true);
    expect(isInWindow(d("2026-07-20T00:00:00Z"), w)).toBe(false);
  });

  it("includes everything when the window is open", () => {
    expect(isInWindow(d("2020-01-01T00:00:00Z"), rangeWindow("all"))).toBe(true);
  });
});

describe("periodLabel", () => {
  it("names the Monday and Sunday of a past week, and a past month", () => {
    const w = rangeWindow("week", -1, d("2026-07-15T12:00:00Z"));
    expect(periodLabel("week", -1, w.since, w.until)).toBe("Jul 6 – Jul 12, 2026");
    const m = rangeWindow("month", -1, d("2026-07-15T12:00:00Z"));
    expect(periodLabel("month", -1, m.since, m.until)).toBe("June 2026");
  });
});
