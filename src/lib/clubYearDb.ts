import { prisma } from "./prisma";
import { summarizeClubYear, type ClubYearReview } from "./clubYear";

const yearBounds = (year: number) => ({ gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) });

/** The whole club's numbers for a calendar year, from stored activity, kudos and race signups. */
export async function loadClubYearReview(year: number, now = new Date()): Promise<ClubYearReview> {
  const bounds = yearBounds(year);
  const [activities, kudosGiven, raceStarts] = await Promise.all([
    prisma.activity.findMany({
      where: { startDateLocal: bounds },
      select: {
        userId: true,
        sportType: true,
        startDateLocal: true,
        distanceMeters: true,
        movingTimeSeconds: true,
        totalElevationGain: true,
      },
    }),
    prisma.kudos.count({ where: { createdAt: bounds } }),
    prisma.raceSignup.count({ where: { race: { date: { ...bounds, lte: now } } } }),
  ]);
  return summarizeClubYear(activities, { year, kudosGiven, raceStarts, now });
}
