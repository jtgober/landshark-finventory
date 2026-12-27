import { prisma } from "./prisma";
import { isSafeAvatarUrl } from "./avatarUrl";
import { getValidAccessToken, STRAVA_API_BASE } from "./strava";

/** How often a member's Strava profile is re-read after an activity syncs. */
export const PROFILE_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;

/** The parts of Strava's athlete object the club keeps (from sign-in or GET /athlete). */
export interface StravaAthleteProfile {
  firstname: string | null;
  lastname: string | null;
  /** The photo URL, or a placeholder path such as "avatar/athlete/large.png" when there's no photo. */
  profile: string | null;
  city: string | null;
}

/** The User columns that mirror a member's Strava profile. */
export function profileFields(athlete: StravaAthleteProfile) {
  return {
    firstName: athlete.firstname,
    lastName: athlete.lastname,
    profileImageUrl: athlete.profile,
    city: athlete.city,
  };
}

/**
 * Re-reads the member's Strava profile (photo, name, city) if it hasn't been read in the last day. Called after an
 * activity syncs, when the member's token is fresh. The check-and-claim is one UPDATE, so two activities arriving
 * together make one Strava call between them. A failed call isn't retried until the next day, so a Strava outage
 * can't multiply requests. Returns whether a refresh ran.
 */
export async function refreshProfileIfStale(userId: string, now = new Date()): Promise<boolean> {
  const claimed = await prisma.user.updateMany({
    where: {
      id: userId,
      OR: [
        { profileCheckedAt: null },
        { profileCheckedAt: { lt: new Date(now.getTime() - PROFILE_REFRESH_INTERVAL_MS) } },
      ],
    },
    data: { profileCheckedAt: now },
  });
  if (claimed.count === 0) return false;

  await readAndSaveProfile(userId);
  return true;
}

/** Thrown when Strava won't give the member's profile; `status` is Strava's HTTP status. */
export class StravaProfileError extends Error {
  constructor(
    readonly status: number,
    body: string,
  ) {
    super(`Strava profile refresh failed: ${status} ${body}`);
  }
}

/** Reads GET /athlete with the member's token and saves the profile fields. */
async function readAndSaveProfile(userId: string, extra: { profileCheckedAt?: Date } = {}) {
  const accessToken = await getValidAccessToken(userId);
  const res = await fetch(`${STRAVA_API_BASE}/athlete`, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new StravaProfileError(res.status, await res.text());

  const athlete = (await res.json()) as StravaAthleteProfile;
  const fields = profileFields(athlete);
  await prisma.user.update({ where: { id: userId }, data: { ...fields, ...extra } });
  return fields;
}

/**
 * Re-reads the member's Strava profile now, ignoring the daily limit: for an admin checking one member. Returns the
 * saved fields and whether Strava has a real photo for them (members without one get a placeholder path).
 */
export async function refreshProfileNow(userId: string, now = new Date()) {
  const fields = await readAndSaveProfile(userId, { profileCheckedAt: now });
  return { ...fields, hasPhoto: isSafeAvatarUrl(fields.profileImageUrl) };
}
