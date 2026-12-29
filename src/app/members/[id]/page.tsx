import Link from "next/link";
import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { activitySummary, formatCount, formatDistance, formatElevation, formatMemberSince, stravaAthleteUrl } from "@/lib/format";
import { isInWindow, parseOffset, periodLabel, rangeWindow } from "@/lib/dateRange";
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

export default async function MemberProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ offset?: string }>;
}) {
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

  // Same calendar week and month as the leaderboard.
  const now = new Date();
  const week = rangeWindow("week", 0, now);
  const month = rangeWindow("month", 0, now);

  const sumDistance = (list: typeof activities) => list.reduce((sum, a) => sum + a.distanceMeters, 0);

  const weekDistance = sumDistance(activities.filter((a) => isInWindow(a.startDateLocal, week)));
  const monthActivities = activities.filter((a) => isInWindow(a.startDateLocal, month));
  const monthDistance = sumDistance(monthActivities);

  // Recent Activity shows one week at a time; `offset` counts weeks back, as on the dashboard.
  const offset = parseOffset((await searchParams).offset, "week");
  const recentWeek = rangeWindow("week", offset, now);
  const recentLabel = periodLabel("week", offset, recentWeek.since, recentWeek.until);
  const recentActivities = activities.filter((a) => isInWindow(a.startDateLocal, recentWeek));
  const hasOlderActivity = activities.some((a) => isInWindow(a.startDateLocal, { until: recentWeek.since }));
  // The anchor keeps the list in view when paging.
  const recentHref = (weeks: number) => `/members/${id}${weeks < 0 ? `?offset=${weeks}` : ""}#recent`;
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

        <section id="recent" className="scroll-mt-4">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 className="text-lg font-semibold">Recent Activity — {recentLabel}</h2>
            {recentActivities.length > 0 && (
              <span className="text-sm text-gray-500">
                {formatCount(recentActivities.length)} {recentActivities.length === 1 ? "activity" : "activities"},{" "}
                {formatDistance(sumDistance(recentActivities))}
              </span>
            )}
          </div>
          {activities.length > 0 && (
            <nav aria-label="Recent activity weeks" className="mb-3 flex items-center gap-3 text-sm">
              {hasOlderActivity ? (
                <Link
                  href={recentHref(offset - 1)}
                  className="whitespace-nowrap rounded-full border border-gray-300 px-3 py-1 text-gray-600"
                >
                  &larr; Prev
                </Link>
              ) : (
                <span className="whitespace-nowrap rounded-full border border-gray-200 px-3 py-1 text-gray-300">
                  &larr; Prev
                </span>
              )}
              {offset < 0 ? (
                <Link
                  href={recentHref(offset + 1)}
                  className="whitespace-nowrap rounded-full border border-gray-300 px-3 py-1 text-gray-600"
                >
                  Next &rarr;
                </Link>
              ) : (
                <span className="whitespace-nowrap rounded-full border border-gray-200 px-3 py-1 text-gray-300">
                  Next &rarr;
                </span>
              )}
            </nav>
          )}
          <ul className="space-y-3">
            {recentActivities.length === 0 && (
              <li className="rounded-lg border bg-white p-4 text-sm text-gray-500">
                {activities.length === 0
                  ? "No activity yet."
                  : offset === 0
                    ? "No activity yet this week."
                    : "No activity this week."}
              </li>
            )}
            {recentActivities.map((activity) => (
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
