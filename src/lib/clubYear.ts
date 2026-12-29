import type { ClubCardData } from "./shareCard";
import { categorizeSport } from "./sport";

const MILE = 1609.34;
const FEET_PER_METER = 3.28084;
export const EARTH_MILES = 24_901;
export const EVEREST_FEET = 29_032;
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export interface ClubYearActivity {
  userId: string;
  sportType: string;
  /** Strava's local start time, wall-clock digits read with UTC getters. */
  startDateLocal: Date;
  distanceMeters: number;
  movingTimeSeconds: number;
  totalElevationGain: number;
}

/** The whole club's year, for the shareable club Year in Review card. */
export interface ClubYearReview {
  year: number;
  /** Members who logged at least one activity. */
  members: number;
  activities: number;
  totalMiles: number;
  runMiles: number;
  rideMiles: number;
  swimMiles: number;
  hours: number;
  elevationFeet: number;
  /** Miles per month, January first. */
  monthlyMiles: number[];
  /** The month with the most miles, or null with no activity. */
  busiestMonth: string | null;
  kudosGiven: number;
  /** Club races members signed up for whose date has passed (one per member per race). */
  raceStarts: number;
  /** True while the year is still going, so the card says "so far". */
  inProgress: boolean;
}

export function summarizeClubYear(
  activities: ClubYearActivity[],
  extra: { year: number; kudosGiven: number; raceStarts: number; now: Date },
): ClubYearReview {
  const monthlyMeters = Array<number>(12).fill(0);
  const members = new Set<string>();
  let total = 0,
    run = 0,
    ride = 0,
    swim = 0,
    seconds = 0,
    climb = 0,
    count = 0;
  for (const a of activities) {
    if (a.startDateLocal.getUTCFullYear() !== extra.year) continue;
    count++;
    members.add(a.userId);
    total += a.distanceMeters;
    seconds += a.movingTimeSeconds;
    climb += a.totalElevationGain;
    monthlyMeters[a.startDateLocal.getUTCMonth()] += a.distanceMeters;
    const sport = categorizeSport(a.sportType);
    if (sport === "run") run += a.distanceMeters;
    else if (sport === "ride") ride += a.distanceMeters;
    else if (sport === "swim") swim += a.distanceMeters;
  }
  const peak = Math.max(...monthlyMeters);
  return {
    year: extra.year,
    members: members.size,
    activities: count,
    totalMiles: total / MILE,
    runMiles: run / MILE,
    rideMiles: ride / MILE,
    swimMiles: swim / MILE,
    hours: seconds / 3600,
    elevationFeet: climb * FEET_PER_METER,
    monthlyMiles: monthlyMeters.map((m) => m / MILE),
    busiestMonth: peak > 0 ? MONTHS[monthlyMeters.indexOf(peak)] : null,
    kudosGiven: extra.kudosGiven,
    raceStarts: extra.raceStarts,
    inProgress: extra.now.getTime() < Date.UTC(extra.year + 1, 0, 1),
  };
}

const whole = (n: number) => Math.round(n).toLocaleString("en-US");
/** "2.4" for big multiples, "0.35" for small ones, so a first-year club still gets a real number. */
export const times = (n: number) => (n >= 10 ? whole(n) : n >= 1 ? n.toFixed(1) : n.toFixed(2));

/** "That's 2.4 times around the Earth." */
export function earthLine(totalMiles: number): string {
  return `That's ${times(totalMiles / EARTH_MILES)} times around the Earth.`;
}

/** "12.3 times up Everest" */
export function everestLine(elevationFeet: number): string {
  return `${times(elevationFeet / EVEREST_FEET)} times up Everest`;
}

/** The Facebook caption that goes with the card. */
export function clubYearCaption(r: ClubYearReview, siteUrl: string): string {
  const lines = [
    `Louisville Landsharks ${r.year}${r.inProgress ? " so far" : ""}: the whole club, together.`,
    "",
    `${whole(r.members)} members logged ${whole(r.activities)} activities and covered ${whole(r.totalMiles)} miles. ${earthLine(r.totalMiles)}`,
    "",
    `Run: ${whole(r.runMiles)} mi`,
    `Bike: ${whole(r.rideMiles)} mi`,
    `Swim: ${whole(r.swimMiles)} mi`,
    `Climbed: ${whole(r.elevationFeet)} ft (${everestLine(r.elevationFeet)})`,
    `Time moving: ${whole(r.hours)} hours`,
  ];
  if (r.raceStarts > 0) lines.push(`Race starts: ${whole(r.raceStarts)}`);
  if (r.busiestMonth) lines.push(`Busiest month: ${r.busiestMonth}`);
  lines.push("", `See the whole year: ${siteUrl}`);
  return lines.join("\n");
}

/** What the share card shows. */
export function clubYearCardData(r: ClubYearReview): ClubCardData {
  const stats: ClubCardData["stats"] = [
    { label: "Members active", value: whole(r.members) },
    { label: "Activities", value: whole(r.activities) },
    { label: "Hours moving", value: whole(r.hours) },
    { label: "Feet climbed", value: whole(r.elevationFeet), note: everestLine(r.elevationFeet) },
    r.raceStarts > 0
      ? { label: "Race starts", value: whole(r.raceStarts) }
      : { label: "Kudos given", value: whole(r.kudosGiven) },
    { label: "Busiest month", value: r.busiestMonth ?? "None yet" },
  ];
  return {
    title: `${r.year} Year in Review`,
    subtitle: r.inProgress ? `The whole club, ${r.year} so far` : "The whole club, together",
    totalMiles: whole(r.totalMiles),
    comparison: earthLine(r.totalMiles),
    sports: [
      { label: "RUN", value: `${whole(r.runMiles)} mi` },
      { label: "BIKE", value: `${whole(r.rideMiles)} mi` },
      { label: "SWIM", value: `${whole(r.swimMiles)} mi` },
    ],
    stats,
    chart: { title: "Miles by month", values: r.monthlyMiles, labels: MONTHS.map((m) => m[0]) },
  };
}
