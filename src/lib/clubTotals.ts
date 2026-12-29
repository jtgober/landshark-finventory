import { everestLine, times } from "./clubYear";
import { clubToday } from "./clubTime";
import { periodLabel } from "./dateRange";
import { formatCount, formatDistance, formatElevation, formatHours } from "./format";
import type { GroupRow } from "./leaderboard";
import type { ClubCardData } from "./shareCard";
import { CLOSING_LINE } from "./shareTop5";
import { categorizeSport } from "./sport";

const DAY_MS = 24 * 60 * 60 * 1000;
const METERS_PER_MILE = 1609.34;
/** 2.4 mi swim + 112 mi bike + 26.2 mi run. */
export const FULL_TRIATHLON_MILES = 140.6;

/** The two periods with a club totals card; a whole year has the Year in Review card instead. */
export type TotalsRange = "week" | "month";

export function isTotalsRange(range: string | null): range is TotalsRange {
  return range === "week" || range === "month";
}

/** The whole club's totals over a period, every sport included. */
export interface ClubTotals {
  members: number;
  activities: number;
  distanceMeters: number;
  runMeters: number;
  rideMeters: number;
  swimMeters: number;
  movingTimeSeconds: number;
  elevationMeters: number;
}

export function sumClubTotals(rows: GroupRow[]): ClubTotals {
  const meters = { run: 0, ride: 0, swim: 0, other: 0 };
  const totals = { activities: 0, distanceMeters: 0, movingTimeSeconds: 0, elevationMeters: 0 };
  for (const row of rows) {
    meters[categorizeSport(row.sportType)] += row.distanceMeters;
    totals.activities += row.count;
    totals.distanceMeters += row.distanceMeters;
    totals.movingTimeSeconds += row.movingTimeSeconds;
    totals.elevationMeters += row.elevationMeters;
  }
  return {
    ...totals,
    members: new Set(rows.map((r) => r.userId)).size,
    runMeters: meters.run,
    rideMeters: meters.ride,
    swimMeters: meters.swim,
  };
}

/** Meters for each calendar day of the window, first day first. */
export function dailyMeters(
  activities: { startDateLocal: Date; distanceMeters: number }[],
  since: Date,
  until: Date,
): number[] {
  const days = Array<number>(Math.round((until.getTime() - since.getTime()) / DAY_MS)).fill(0);
  for (const a of activities) {
    const day = Math.floor((a.startDateLocal.getTime() - since.getTime()) / DAY_MS);
    if (day >= 0 && day < days.length) days[day] += a.distanceMeters;
  }
  return days;
}

/** "That's 3.1 full-distance triathlons." */
export function triathlonLine(meters: number): string {
  const count = times(meters / METERS_PER_MILE / FULL_TRIATHLON_MILES);
  return `That's ${count} full-distance ${count === "1.0" ? "triathlon" : "triathlons"}.`;
}

const plural = (n: number, one: string, many: string) => `${formatCount(n)} ${n === 1 ? one : many}`;

/** The Facebook caption. `phrase` is periodPhrase()'s text: "this week", "in November 2026", ... */
export function clubTotalsCaption(t: ClubTotals, phrase: string, siteUrl: string): string {
  return [
    `Landshark club totals ${phrase}!`,
    "",
    `${plural(t.members, "member", "members")} logged ${plural(t.activities, "activity", "activities")} and covered ${formatDistance(t.distanceMeters)}. ${triathlonLine(t.distanceMeters)}`,
    "",
    `Run: ${formatDistance(t.runMeters)}`,
    `Bike: ${formatDistance(t.rideMeters)}`,
    `Swim: ${formatDistance(t.swimMeters)}`,
    `Climbed: ${formatElevation(t.elevationMeters)}`,
    `Time moving: ${formatHours(t.movingTimeSeconds)}`,
    "",
    CLOSING_LINE,
    "",
    `See the club dashboard: ${siteUrl}`,
  ].join("\n");
}

const DAY_INITIALS = ["M", "T", "W", "T", "F", "S", "S"];
const withoutUnit = (text: string) => text.replace(/ \w+$/, "");

/** What the share card shows. `daily` comes from dailyMeters() over the same window. */
export function clubTotalsCardData(
  t: ClubTotals,
  daily: number[],
  longestMeters: number,
  period: { range: TotalsRange; since: Date; until: Date; now: Date },
): ClubCardData {
  const { range, since, until, now } = period;
  // A shared image outlives "This Week", so always name the dates, as a past period does.
  const dates = periodLabel(range, -1, since, until).replace("–", "-");
  const peak = Math.max(...daily);
  const busiest = new Date(since.getTime() + daily.indexOf(peak) * DAY_MS);
  const busiestDay = busiest.toLocaleDateString(
    "en-US",
    range === "week" ? { weekday: "long", timeZone: "UTC" } : { month: "short", day: "numeric", timeZone: "UTC" },
  );
  return {
    title: range === "week" ? "Week in Review" : "Month in Review",
    subtitle: `${dates}${clubToday(now) < until ? " so far" : ""}`,
    totalMiles: withoutUnit(formatDistance(t.distanceMeters)),
    comparison: triathlonLine(t.distanceMeters),
    sports: [
      { label: "RUN", value: formatDistance(t.runMeters) },
      { label: "BIKE", value: formatDistance(t.rideMeters) },
      { label: "SWIM", value: formatDistance(t.swimMeters) },
    ],
    stats: [
      { label: "Members active", value: formatCount(t.members) },
      { label: "Activities", value: formatCount(t.activities) },
      { label: "Hours moving", value: withoutUnit(formatHours(t.movingTimeSeconds)) },
      {
        label: "Feet climbed",
        value: withoutUnit(formatElevation(t.elevationMeters)),
        note: everestLine(t.elevationMeters * 3.28084),
      },
      { label: "Longest activity", value: formatDistance(longestMeters) },
      { label: "Busiest day", value: peak > 0 ? busiestDay : "None yet" },
    ],
    chart: {
      title: "Miles by day",
      values: daily.map((m) => m / METERS_PER_MILE),
      // A month has too many days to label each one.
      labels: daily.map((_, i) => (range === "week" ? DAY_INITIALS[i] : i === 0 || (i + 1) % 5 === 0 ? String(i + 1) : "")),
    },
  };
}
