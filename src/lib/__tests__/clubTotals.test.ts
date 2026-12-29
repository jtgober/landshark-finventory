import { describe, expect, it } from "vitest";
import { clubTotalsCaption, clubTotalsCardData, dailyMeters, sumClubTotals, triathlonLine } from "../clubTotals";
import { rangeWindow } from "../dateRange";
import { renderClubCard } from "../renderShareCard";

const MILE = 1609.34;
const row = (userId: string, sportType: string, miles: number, count = 1) => ({
  userId,
  sportType,
  distanceMeters: miles * MILE,
  movingTimeSeconds: 3600 * count,
  elevationMeters: 100,
  count,
});
const totals = sumClubTotals([row("a", "Run", 10, 2), row("a", "VirtualRide", 50), row("b", "Swim", 1), row("b", "Yoga", 0)]);

const now = new Date("2026-12-29T20:00:00Z");
const windowOf = (range: "week" | "month", offset = 0) => {
  const { since, until } = rangeWindow(range, offset, now);
  return { range, since: since!, until: until!, now };
};

describe("sumClubTotals", () => {
  it("adds every sport and counts each member once", () => {
    expect(totals.members).toBe(2);
    expect(totals.activities).toBe(5);
    expect(totals.distanceMeters / MILE).toBeCloseTo(61);
    expect(totals.runMeters / MILE).toBeCloseTo(10);
    expect(totals.rideMeters / MILE).toBeCloseTo(50);
    expect(totals.swimMeters / MILE).toBeCloseTo(1);
  });
});

describe("dailyMeters", () => {
  it("puts activities on their local day and ignores ones outside the window", () => {
    const w = windowOf("week");
    const at = (iso: string) => ({ startDateLocal: new Date(iso), distanceMeters: 5 });
    const days = dailyMeters(
      [at("2026-12-27T23:59:59Z"), at("2026-12-28T00:00:00Z"), at("2027-01-03T23:59:59Z"), at("2027-01-04T00:00:00Z")],
      w.since,
      w.until,
    );
    expect(days).toEqual([5, 0, 0, 0, 0, 0, 5]);
  });

  it("has one entry per day of the month", () => {
    const w = windowOf("month", -1);
    expect(dailyMeters([], w.since, w.until)).toHaveLength(30);
  });
});

describe("clubTotalsCardData", () => {
  it("names the dates and says so far only while the period is running", () => {
    const week = clubTotalsCardData(totals, [0, MILE, 0, 0, 0, 0, 0], MILE, windowOf("week"));
    expect(week.title).toBe("Week in Review");
    expect(week.subtitle).toBe("Dec 28 - Jan 3, 2027 so far");
    expect(week.stats.at(-1)?.value).toBe("Tuesday");
    expect(week.totalMiles).toBe("61.0");
    const month = clubTotalsCardData(totals, Array(30).fill(MILE), MILE, windowOf("month", -1));
    expect(month.subtitle).toBe("November 2026");
    expect(month.stats.at(-1)?.value).toBe("Nov 1");
    expect(month.chart.labels.filter(Boolean)).toEqual(["1", "5", "10", "15", "20", "25", "30"]);
  });

  it("draws as a PNG for a week and a month", async () => {
    for (const [range, days] of [["week", 7], ["month", 31]] as const) {
      const data = clubTotalsCardData(totals, Array(days).fill(MILE), MILE, windowOf(range));
      const { png, degraded } = await renderClubCard({ data, logo: null, font: null, siteHost: "club.example" });
      expect(degraded).toBeNull();
      expect(new Uint8Array(png).slice(1, 4)).toEqual(new Uint8Array([0x50, 0x4e, 0x47]));
    }
  });
});

describe("clubTotalsCaption", () => {
  it("gives the totals and the link", () => {
    const caption = clubTotalsCaption(totals, "this week", "https://club.example");
    expect(caption).toContain("Landshark club totals this week!");
    expect(caption).toContain("2 members logged 5 activities and covered 61.0 mi.");
    expect(caption).toContain("Bike: 50.0 mi");
    expect(caption.endsWith("https://club.example")).toBe(true);
  });

  it("reads well for one member and one triathlon", () => {
    const one = clubTotalsCaption(sumClubTotals([row("a", "Run", 1)]), "this week", "x");
    expect(one).toContain("1 member logged 1 activity");
    expect(triathlonLine(140.6 * MILE)).toBe("That's 1.0 full-distance triathlon.");
  });
});
