import { describe, expect, it } from "vitest";
import { clubYearCaption, earthLine, everestLine, summarizeClubYear } from "../clubYear";

const a = (userId: string, sportType: string, miles: number, date: string, hours = 1, feet = 0) => ({
  userId,
  sportType,
  distanceMeters: miles * 1609.34,
  movingTimeSeconds: hours * 3600,
  totalElevationGain: feet / 3.28084,
  startDateLocal: new Date(date),
});

describe("summarizeClubYear", () => {
  const activities = [
    a("dana", "Run", 10, "2026-03-02T07:00:00Z", 1.5, 300),
    a("dana", "Ride", 50, "2026-07-04T08:00:00Z", 3, 2000),
    a("eli", "OpenWaterSwim", 1, "2026-07-10T06:00:00Z", 0.5),
    a("eli", "WeightTraining", 0, "2026-07-11T06:00:00Z", 1),
    a("eli", "Run", 100, "2025-12-31T07:00:00Z"),
  ];
  const r = summarizeClubYear(activities, {
    year: 2026,
    kudosGiven: 42,
    raceStarts: 3,
    now: new Date("2026-12-27T12:00:00Z"),
  });

  it("adds up the year's activities and ignores other years", () => {
    expect(r.members).toBe(2);
    expect(r.activities).toBe(4);
    expect(r.totalMiles).toBeCloseTo(61);
    expect(r.runMiles).toBeCloseTo(10);
    expect(r.rideMiles).toBeCloseTo(50);
    expect(r.swimMiles).toBeCloseTo(1);
    expect(r.hours).toBeCloseTo(6);
    expect(r.elevationFeet).toBeCloseTo(2300);
  });

  it("finds the busiest month and fills every month", () => {
    expect(r.monthlyMiles).toHaveLength(12);
    expect(r.monthlyMiles[6]).toBeCloseTo(51);
    expect(r.busiestMonth).toBe("July");
  });

  it("says the year is in progress until it ends", () => {
    expect(r.inProgress).toBe(true);
    const done = summarizeClubYear([], {
      year: 2026,
      kudosGiven: 0,
      raceStarts: 0,
      now: new Date("2027-01-01T00:00:00Z"),
    });
    expect(done.inProgress).toBe(false);
    expect(done.busiestMonth).toBeNull();
  });

  it("writes a caption with the totals and the link", () => {
    const caption = clubYearCaption(r, "https://club.example");
    expect(caption).toContain("2026 so far");
    expect(caption).toContain("2 members logged 4 activities and covered 61 miles.");
    expect(caption).toContain("Race starts: 3");
    expect(caption).toContain("Busiest month: July");
    expect(caption.endsWith("https://club.example")).toBe(true);
  });
});

describe("comparisons", () => {
  it("keeps small multiples readable", () => {
    expect(earthLine(24_901 * 2.43)).toBe("That's 2.4 times around the Earth.");
    expect(earthLine(5000)).toBe("That's 0.20 times around the Earth.");
    expect(everestLine(29_032 * 12)).toBe("12 times up Everest");
  });
});
