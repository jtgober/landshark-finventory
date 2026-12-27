import { sportTypeLabel } from "./sport";

/** Miles with a thousands separator: one decimal under 1,000 mi ("24.8 mi", "726.0 mi"), whole miles above ("15,262 mi"). */
export function formatDistance(meters: number): string {
  const miles = Math.max(0, meters) / 1609.34;
  if (miles < 999.95) return `${miles.toFixed(1)} mi`;
  return `${Math.round(miles).toLocaleString("en-US")} mi`;
}

/** A plain count with a thousands separator: "1,372". */
export function formatCount(n: number): string {
  return n.toLocaleString("en-US");
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

/** Total time as hours for team stats: "42.5 hrs" under 100 hours, "1,276 hrs" above. */
export function formatHours(seconds: number): string {
  const hours = Math.max(0, seconds) / 3600;
  if (hours < 100) return `${hours.toFixed(1)} hrs`;
  return `${Math.round(hours).toLocaleString("en-US")} hrs`;
}

export function formatElevation(meters: number): string {
  const feet = Math.round(meters * 3.28084);
  return `${feet.toLocaleString("en-US")} ft`;
}

function formatMinSec(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.round(totalSeconds % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function formatPacePerMile(movingTimeSeconds: number, distanceMeters: number): string {
  const miles = distanceMeters / 1609.34;
  if (miles <= 0) return "--";
  return `${formatMinSec(movingTimeSeconds / miles)} /mi`;
}

export function formatPacePer100m(movingTimeSeconds: number, distanceMeters: number): string {
  if (distanceMeters <= 0) return "--";
  return `${formatMinSec((movingTimeSeconds / distanceMeters) * 100)} /100m`;
}

export function formatSpeedMph(averageSpeedMetersPerSecond: number | null): string {
  if (!averageSpeedMetersPerSecond) return "--";
  return `${(averageSpeedMetersPerSecond * 2.23694).toFixed(1)} mph`;
}

export function formatRaceDate(date: Date): string {
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "Member since March 2026", from the date a member first connected. */
export function formatMemberSince(joined: Date): string {
  return `Member since ${joined.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}`;
}

/** The member's public profile on Strava. */
export function stravaAthleteUrl(stravaAthleteId: bigint | number | string): string {
  return `https://www.strava.com/athletes/${stravaAthleteId}`;
}

/** One line under an activity: "Virtual ride · 21.0 mi · 1h 34m", leaving out distance when there is none (weights, yoga). */
export function activitySummary(sportType: string, distanceMeters: number, movingTimeSeconds: number): string {
  const parts = [sportTypeLabel(sportType)];
  if (distanceMeters >= 16) parts.push(formatDistance(distanceMeters));
  parts.push(formatDuration(movingTimeSeconds));
  return parts.join(" · ");
}
