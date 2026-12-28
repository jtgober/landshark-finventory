import { prisma } from "./prisma";
import { summarizeCharts, type ClubChartData } from "./clubCharts";

/** Loads the year, the year before, and enough earlier days to cover a week that crosses New Year. */
export async function loadClubCharts(year: number, now = new Date()): Promise<ClubChartData> {
  const activities = await prisma.activity.findMany({
    where: { startDateLocal: { gte: new Date(Date.UTC(year - 1, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) } },
    select: { startDateLocal: true, movingTimeSeconds: true },
  });
  return summarizeCharts(activities, year, now);
}
