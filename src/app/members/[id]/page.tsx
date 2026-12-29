import Link from "next/link";
import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { activitySummary, formatDistance, formatElevation, formatMemberSince, stravaAthleteUrl } from "@/lib/format";
import { isInWindow, rangeWindow } from "@/lib/dateRange";
import { categorizeSport, type SportCategory } from "@/lib/sport";
import KudosButton from "@/components/KudosButton";
import BadgeShelf from "@/components/BadgeShelf";
import YearOverYearTable from "@/components/YearOverYearTable";
import { getMemberYearSummaries } from "@/lib/yearSummaryDb";
import { computeAthleteStats } from "@/lib/athleteStats";
import { metersToMiles } from "@/lib/units";
import { yearlyMeters } from "@/lib/yearlyBadges";
import NavBar from "@/components/NavBar";
import Avatar from "@/components/Avatar";

const SPORT_BAR_LABELS: Record<SportCategory, string> = {
  run: "Run",
  ride: "Bike",
  swim: "Swim",
  other: "Other",
};

export default async function MemberProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/");

  const { id } = await params;

  const member = await prisma.user.findUnique({ where: { id } });
  if (!member) notFound();

  const activities = await prisma.activity.findMany({
    where: { userId: id },
    include: { kudos: true },
    orderBy: { startDate: "desc" },
  });

  // eslint-disable-next-line react-hooks/purity -- server component: runs once per request, so reading the clock is intended.
  const now = Date.now();
  // Same Monday-to-Sunday week as the leaderboard.
  const week = rangeWindow("week", 0, new Date(now));
  const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

  const sumDistance = (list: typeof activities) => list.reduce((sum, a) => sum + a.distanceMeters, 0);

  const weekDistance = sumDistance(activities.filter((a) => isInWindow(a.startDateLocal, week)));
  const monthActivities = activities.filter((a) => a.startDate >= monthAgo);
  const monthDistance = sumDistance(monthActivities);
  const allTimeDistance = sumDistance(activities);
  const kudosReceived = activities.reduce((sum, a) => sum + a.kudos.length, 0);

  let totalElevation = 0;
  let bikeElevation = 0;
  let runElevation = 0;
  for (const a of activities) {
    totalElevation += a.totalElevationGain;
    const category = categorizeSport(a.sportType);
    if (category === "ride") bikeElevation += a.totalElevationGain;
    else if (category === "run") runElevation += a.totalElevationGain;
  }

  const sportDistances: Record<SportCategory, number> = { run: 0, ride: 0, swim: 0, other: 0 };
  for (const activity of monthActivities) {
    sportDistances[categorizeSport(activity.sportType)] += activity.distanceMeters;
  }
  const maxSportDistance = Math.max(sportDistances.run, sportDistances.ride, sportDistances.swim, 1);

  const [earnedAchievements, yearlyBadges] = await Promise.all([
    prisma.userAchievement.findMany({ where: { userId: id }, select: { key: true, awardedAt: true } }),
    prisma.userYearlyBadge.findMany({ where: { userId: id } }),
  ]);
  const yearSummaries = await getMemberYearSummaries(id);
  const raceSignupCount = await prisma.raceSignup.count({ where: { userId: id } });
  const athleteStats = computeAthleteStats(activities, { raceSignups: raceSignupCount, memberSince: member.createdAt });
  const badgeYear = new Date().getFullYear();
  const yearMeters = yearlyMeters(activities, badgeYear);
  const currentYearMiles = {
    RIDE: metersToMiles(yearMeters.RIDE),
    RUN: metersToMiles(yearMeters.RUN),
    SWIM: metersToMiles(yearMeters.SWIM),
  };

  const currentUserId = session.user.id;
  const memberName = `${member.firstName ?? ""} ${member.lastName ?? ""}`.trim() || "Club Member";

  return (
    <>
      <NavBar />
      <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
        <Link href="/dashboard" className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500">
          &larr; Back to dashboard
        </Link>

        <div className="mb-6 flex items-center gap-4 rounded-lg border bg-white p-4 sm:p-6">
          <Avatar name={memberName} image={member.profileImageUrl} className="h-16 w-16 text-xl sm:h-20 sm:w-20 sm:text-2xl" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold sm:text-2xl">{memberName}</h1>
            {member.city && <p className="text-sm text-gray-500">{member.city}</p>}
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span className="text-gray-500">{formatMemberSince(member.createdAt)}</span>
              <a
                href={stravaAthleteUrl(member.stravaAthleteId)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-shark-700 underline-offset-2 hover:underline"
              >
                View on Strava
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </p>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border bg-white p-4">
            <p className="text-xs text-gray-500">This Week</p>
            <p className="text-xl font-bold font-display tabular-nums sm:text-2xl">{formatDistance(weekDistance)}</p>
          </div>
          <div className="rounded-lg border bg-white p-4">
            <p className="text-xs text-gray-500">This Month</p>
            <p className="text-xl font-bold font-display tabular-nums sm:text-2xl">{formatDistance(monthDistance)}</p>
          </div>
          <div className="rounded-lg border bg-white p-4">
            <p className="text-xs text-gray-500">All Time</p>
            <p className="text-xl font-bold font-display tabular-nums sm:text-2xl">{formatDistance(allTimeDistance)}</p>
          </div>
          <div className="rounded-lg border bg-white p-4">
            <p className="text-xs text-gray-500">Kudos Received</p>
            <p className="text-xl font-bold font-display tabular-nums sm:text-2xl">{kudosReceived}</p>
          </div>
        </div>

        <section className="mb-6">
          <h2 className="mb-3 text-lg font-semibold">Elevation Climbed (All Time)</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="col-span-2 rounded-lg border bg-white p-4 sm:col-span-1">
              <p className="text-xs text-gray-500">Total</p>
              <p className="text-xl font-bold font-display tabular-nums sm:text-2xl">{formatElevation(totalElevation)}</p>
            </div>
            <div className="rounded-lg border bg-white p-4">
              <p className="text-xs text-gray-500">Bike</p>
              <p className="text-xl font-bold font-display tabular-nums sm:text-2xl">{formatElevation(bikeElevation)}</p>
            </div>
            <div className="rounded-lg border bg-white p-4">
              <p className="text-xs text-gray-500">Run</p>
              <p className="text-xl font-bold font-display tabular-nums sm:text-2xl">{formatElevation(runElevation)}</p>
            </div>
          </div>
        </section>

        <section className="mb-6">
          <h2 className="mb-3 text-lg font-semibold">By Sport (This Month)</h2>
          <div className="space-y-2 rounded-lg border bg-white p-4">
            {(["run", "ride", "swim"] as const).map((cat) => (
              <div key={cat}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium">{SPORT_BAR_LABELS[cat]}</span>
                  <span className="text-gray-500">{formatDistance(sportDistances[cat])}</span>
                </div>
                <div className="h-2 rounded-full bg-gray-100">
                  <div
                    className="h-2 rounded-full bg-shark-600"
                    style={{ width: `${(sportDistances[cat] / maxSportDistance) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {yearSummaries.length > 0 && (
          <section className="mb-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">Year over year</h2>
              <Link
                href={`/year-in-review/${yearSummaries[yearSummaries.length - 1].year}${id === currentUserId ? "" : `?member=${id}`}`}
                className="text-sm font-medium text-shark-700"
              >
                Year in review &rarr;
              </Link>
            </div>
            <YearOverYearTable summaries={yearSummaries} />
          </section>
        )}

        <BadgeShelf
          memberId={id}
          stats={athleteStats}
          earned={earnedAchievements}
          yearlyBadges={yearlyBadges}
          currentYear={badgeYear}
          currentYearMiles={currentYearMiles}
        />

        <section>
          <h2 className="mb-3 text-lg font-semibold">Recent Activity</h2>
          <ul className="space-y-3">
            {activities.length === 0 && (
              <li className="rounded-lg border bg-white p-4 text-sm text-gray-500">No activity yet.</li>
            )}
            {activities.slice(0, 10).map((activity) => (
              <li
                key={activity.id}
                className="flex items-start justify-between gap-3 rounded-lg border bg-white p-3 sm:items-center sm:p-4"
              >
                <Link href={`/activities/${activity.id}`} className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-medium hover:underline">{activity.name}</p>
                  <p className="text-sm text-gray-500">
                    {activitySummary(activity.sportType, activity.distanceMeters, activity.movingTimeSeconds)}
                  </p>
                </Link>
                <div className="shrink-0">
                  <KudosButton
                    activityId={activity.id}
                    initialCount={activity.kudos.length}
                    initialGiven={activity.kudos.some((k) => k.giverId === currentUserId)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
