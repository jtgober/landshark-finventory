import { describe, expect, it } from "vitest";
import { isRaceEffort, raceDayEffortsByMember, raceDayHasStarted, raceDayWindow } from "../raceDay";

const at = (iso: string) => new Date(iso);
const activity = (userId: string, sportType: string, distanceMeters: number, start: string, movingTimeSeconds = 3600) => ({
  userId,
  sportType,
  distanceMeters,
  movingTimeSeconds,
  startDateLocal: at(start),
});

describe("raceDayWindow", () => {
  it("covers the race's whole calendar day", () => {
    expect(raceDayWindow(at("2026-10-11T00:00:00Z"))).toEqual({
      gte: at("2026-10-11T00:00:00Z"),
      lt: at("2026-10-12T00:00:00Z"),
    });
  });
});

describe("raceDayHasStarted", () => {
  const race = at("2026-10-11T00:00:00Z");
  it("is false the day before and true on race day", () => {
    expect(raceDayHasStarted(race, at("2026-10-10T00:00:00Z"))).toBe(false);
    expect(raceDayHasStarted(race, at("2026-10-11T13:00:00Z"))).toBe(true);
  });
});

describe("isRaceEffort", () => {
  it("keeps sprint-distance legs and drops warm-ups", () => {
    expect(isRaceEffort(activity("u", "Swim", 750, "2026-10-11T07:00:00Z"))).toBe(true);
    expect(isRaceEffort(activity("u", "OpenWaterSwim", 200, "2026-10-11T06:30:00Z"))).toBe(false);
    expect(isRaceEffort(activity("u", "Run", 5000, "2026-10-11T08:00:00Z"))).toBe(true);
    expect(isRaceEffort(activity("u", "Run", 1200, "2026-10-11T06:00:00Z"))).toBe(false);
    expect(isRaceEffort(activity("u", "Ride", 20000, "2026-10-11T07:30:00Z"))).toBe(true);
    expect(isRaceEffort(activity("u", "Ride", 3000, "2026-10-11T05:30:00Z"))).toBe(false);
  });

  it("judges other sports by time", () => {
    expect(isRaceEffort(activity("u", "Rowing", 0, "2026-10-11T08:00:00Z", 1800))).toBe(true);
    expect(isRaceEffort(activity("u", "Workout", 0, "2026-10-11T08:00:00Z", 120))).toBe(false);
  });
});

describe("raceDayEffortsByMember", () => {
  it("groups each member's efforts in start order and leaves out short ones", () => {
    const run = activity("dana", "Run", 21100, "2026-10-11T12:00:00Z");
    const swim = activity("dana", "Swim", 1900, "2026-10-11T07:00:00Z");
    const ride = activity("dana", "Ride", 90000, "2026-10-11T08:00:00Z");
    const warmup = activity("dana", "Run", 800, "2026-10-11T06:00:00Z");
    const eli = activity("eli", "Run", 21100, "2026-10-11T08:00:00Z");
    const result = raceDayEffortsByMember([run, warmup, eli, swim, ride]);
    expect(result.get("dana")).toEqual([swim, ride, run]);
    expect(result.get("eli")).toEqual([eli]);
  });
});
