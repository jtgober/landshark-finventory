import { describe, expect, it } from "vitest";
import { formatElevation, formatHours, formatMemberSince, stravaAthleteUrl } from "../format";

describe("formatHours", () => {
  it("shows one decimal under 100 hours", () => {
    expect(formatHours(0)).toBe("0.0 hrs");
    expect(formatHours(5400)).toBe("1.5 hrs");
    expect(formatHours(99.94 * 3600)).toBe("99.9 hrs");
  });

  it("rounds to whole hours with a thousands separator from 100 hours", () => {
    expect(formatHours(100 * 3600)).toBe("100 hrs");
    expect(formatHours(1276.4 * 3600)).toBe("1,276 hrs");
    expect(formatHours(12345.6 * 3600)).toBe("12,346 hrs");
  });

  it("never goes negative", () => {
    expect(formatHours(-60)).toBe("0.0 hrs");
  });
});

describe("formatElevation", () => {
  it("converts meters to feet with a thousands separator", () => {
    expect(formatElevation(0)).toBe("0 ft");
    expect(formatElevation(100)).toBe("328 ft");
    expect(formatElevation(39_000)).toBe("127,953 ft");
  });
});

describe("formatMemberSince", () => {
  it("shows the month and year the member joined", () => {
    expect(formatMemberSince(new Date(Date.UTC(2026, 2, 14)))).toBe("Member since March 2026");
    expect(formatMemberSince(new Date(Date.UTC(2025, 11, 31, 23, 59)))).toBe("Member since December 2025");
  });
});

describe("stravaAthleteUrl", () => {
  it("links to the athlete's Strava profile, including ids too big for a number", () => {
    expect(stravaAthleteUrl(5000n)).toBe("https://www.strava.com/athletes/5000");
    expect(stravaAthleteUrl(9007199254740993n)).toBe("https://www.strava.com/athletes/9007199254740993");
  });
});
