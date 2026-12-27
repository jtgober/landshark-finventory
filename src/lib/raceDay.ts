import { categorizeSport } from "./sport";

const DAY_MS = 24 * 60 * 60 * 1000;
const MILE = 1609.34;

/**
 * The race's calendar day, as a range on `Activity.startDateLocal`. Race dates are stored as midnight UTC of the
 * day, and Strava's local start times are stored with the wall-clock time as if it were UTC, so both line up
 * without time zones.
 */
export function raceDayWindow(raceDate: Date): { gte: Date; lt: Date } {
  const start = new Date(Date.UTC(raceDate.getUTCFullYear(), raceDate.getUTCMonth(), raceDate.getUTCDate()));
  return { gte: start, lt: new Date(start.getTime() + DAY_MS) };
}

/** Whether the race day has begun, so results can show. Uses the earliest time zone (UTC+14) to never miss one. */
export function raceDayHasStarted(raceDate: Date, now: Date): boolean {
  return now.getTime() >= raceDayWindow(raceDate).gte.getTime() - 14 * 60 * 60 * 1000;
}

/** Shortest activity that still counts as racing, so warm-ups and cool-downs stay off the race page. */
export const MIN_RACE_EFFORT = {
  swimMeters: 300,
  runMeters: MILE,
  rideMeters: 3 * MILE,
  otherSeconds: 10 * 60,
} as const;

export interface RaceDayActivity {
  userId: string;
  sportType: string;
  distanceMeters: number;
  movingTimeSeconds: number;
  startDateLocal: Date;
}

export function isRaceEffort(a: Pick<RaceDayActivity, "sportType" | "distanceMeters" | "movingTimeSeconds">): boolean {
  switch (categorizeSport(a.sportType)) {
    case "swim":
      return a.distanceMeters >= MIN_RACE_EFFORT.swimMeters;
    case "run":
      return a.distanceMeters >= MIN_RACE_EFFORT.runMeters;
    case "ride":
      return a.distanceMeters >= MIN_RACE_EFFORT.rideMeters;
    default:
      return a.movingTimeSeconds >= MIN_RACE_EFFORT.otherSeconds;
  }
}

/** Each member's race-day efforts in the order they started (swim, bike, run for a triathlon). */
export function raceDayEffortsByMember<T extends RaceDayActivity>(activities: T[]): Map<string, T[]> {
  const byMember = new Map<string, T[]>();
  const sorted = activities
    .filter(isRaceEffort)
    .sort((a, b) => a.startDateLocal.getTime() - b.startDateLocal.getTime());
  for (const a of sorted) byMember.set(a.userId, [...(byMember.get(a.userId) ?? []), a]);
  return byMember;
}
