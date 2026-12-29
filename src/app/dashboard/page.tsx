import Link from "next/link";
import { getServerSession } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { activitySummary, formatCount, formatDistance, formatElevation, formatHours } from "@/lib/format";
import { SPORT_TABS } from "@/lib/sport";
import { clubTotalsCaption, isTotalsRange, sumClubTotals } from "@/lib/clubTotals";
import { clubYearNow } from "@/lib/clubTime";
import { isValidRange, parseOffset, periodLabel, PRIMARY_RANGES, rangeWindow, supportsOffset } from "@/lib/dateRange";
import { buildLeaderboard, type GroupRow } from "@/lib/leaderboard";
import {
  ALL_DISCIPLINES_TITLE,
  buildAllCaption,
  buildCaption,
  canShareByElevation,
  cardTitle,
  isShareSport,
  periodPhrase,
} from "@/lib/shareTop5";
import KudosButton from "@/components/KudosButton";
import ShareTop5 from "@/components/ShareTop5";
import NavBar from "@/components/NavBar";
import Avatar from "@/components/Avatar";

const RECENT_PAGE_SIZE = 10;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; sport?: string; offset?: string; by?: string; page?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/");

  const resolvedSearchParams = await searchParams;
  const currentYear = clubYearNow();
  const range =
    resolvedSearchParams.range && isValidRange(resolvedSearchParams.range, currentYear)
      ? resolvedSearchParams.range
      : "week";
  const sport = SPORT_TABS.some((t) => t.key === resolvedSearchParams.sport) ? resolvedSearchParams.sport! : "total";
  // "Climbing" ranking only makes sense for the two sports that gain elevation.
  const canRankByElevation = sport === "run" || sport === "ride";
  const rankByElevation = canRankByElevation && resolvedSearchParams.by === "elevation";
  const byParam = rankByElevation ? "&by=elevation" : "";
  const offset = supportsOffset(range) ? parseOffset(resolvedSearchParams.offset, range) : 0;

  const { since, until } = rangeWindow(range, offset);
  const label = periodLabel(range, offset, since, until);
  const startDateFilter: { gte?: Date; lt?: Date } = {};
  if (since) startDateFilter.gte = since;
  if (until) startDateFilter.lt = until;

  const where = Object.keys(startDateFilter).length ? { startDateLocal: startDateFilter } : {};

  // Totals come from the database grouped by member and sport, so the page never loads every activity
  // in the period; the feed below only loads the ten rows on screen.
  const [groups, totalActivities] = await Promise.all([
    prisma.activity.groupBy({
      by: ["userId", "sportType"],
      where,
      _sum: { distanceMeters: true, movingTimeSeconds: true, totalElevationGain: true },
      _count: { _all: true },
    }),
    prisma.activity.count({ where }),
  ]);

  const lastPage = Math.max(1, Math.ceil(totalActivities / RECENT_PAGE_SIZE));
  const requestedPage = Math.trunc(Number(resolvedSearchParams.page)) || 1;
  const page = Math.min(Math.max(requestedPage, 1), lastPage);

  const [users, recentActivities, yearRows] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: [...new Set(groups.map((g) => g.userId))] } },
      select: { id: true, firstName: true, lastName: true, profileImageUrl: true },
    }),
    prisma.activity.findMany({
      where,
      include: { user: { select: { firstName: true, lastName: true } }, kudos: true },
      orderBy: [{ startDate: "desc" }, { id: "desc" }],
      skip: (page - 1) * RECENT_PAGE_SIZE,
      take: RECENT_PAGE_SIZE,
    }),
    // Years with any club activity, for browsing past-year totals.
    prisma.$queryRaw<{ year: number }[]>`SELECT DISTINCT EXTRACT(YEAR FROM "startDateLocal")::int AS year FROM "Activity"`,
  ]);
  const pastYears = yearRows
    .map((r) => r.year)
    .filter((y) => y < currentYear)
    .sort((a, b) => b - a);
  const usersById = new Map(users.map((u) => [u.id, u]));

  const rows: GroupRow[] = groups.map((g) => ({
    userId: g.userId,
    sportType: g.sportType,
    distanceMeters: g._sum.distanceMeters ?? 0,
    movingTimeSeconds: g._sum.movingTimeSeconds ?? 0,
    elevationMeters: g._sum.totalElevationGain ?? 0,
    count: g._count._all,
  }));

  const leaderboard = buildLeaderboard(rows, usersById, sport, rankByElevation);

  // "Share top 5" covers one discipline at a time on the Run, Bike and Swim tabs; the Total tab shares all three.
  const shareSport = isShareSport(sport) ? sport : null;
  let shareCaption = "";
  let shareImageUrl = "";
  let shareTitle = "";
  let showAllShare = false;
  // The team box can be shared too, for a week or month on the Total tab (a year has its own review card).
  const canShareTotals = sport === "total" && isTotalsRange(range) && rows.length > 0;
  let totalsCaption = "";
  if (shareSport || sport === "total") {
    const headerList = await headers();
    const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";
    const proto = headerList.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
    const siteUrl = `${proto}://${host}`;
    const phrase = periodPhrase(range, offset, label);
    if (shareSport) {
      const shareByElevation = canShareByElevation(shareSport) && rankByElevation;
      shareCaption = buildCaption({
        sport: shareSport,
        byElevation: shareByElevation,
        phrase,
        entries: leaderboard,
        members: usersById,
        siteUrl,
      });
      shareImageUrl = `/api/share/top5?range=${range}&sport=${shareSport}${byParam}&offset=${offset}`;
      shareTitle = `${cardTitle(shareSport, shareByElevation)} - ${label}`;
    } else {
      const leaders = {
        run: buildLeaderboard(rows, usersById, "run", false),
        ride: buildLeaderboard(rows, usersById, "ride", false),
        swim: buildLeaderboard(rows, usersById, "swim", false),
      };
      showAllShare = leaders.run.length + leaders.ride.length + leaders.swim.length > 0;
      shareCaption = buildAllCaption({ phrase, leaders, members: usersById, siteUrl });
      shareImageUrl = `/api/share/top5?range=${range}&sport=all&offset=${offset}`;
      shareTitle = `${ALL_DISCIPLINES_TITLE} - ${label}`;
      totalsCaption = clubTotalsCaption(sumClubTotals(rows), phrase, siteUrl);
    }
  }

  const teamDistanceMeters = leaderboard.reduce((sum, entry) => sum + entry.distanceMeters, 0);
  const teamActivityCount = leaderboard.reduce((sum, entry) => sum + entry.count, 0);
  const teamParticipantCount = leaderboard.length;
  // Like the distance total, these follow the selected sport tab (all sports on Total).
  const teamElevationMeters = leaderboard.reduce((sum, entry) => sum + entry.elevationMeters, 0);
  const teamMovingSeconds = leaderboard.reduce((sum, entry) => sum + entry.movingTimeSeconds, 0);

  const recentHref = (p: number) =>
    `/dashboard?range=${range}&sport=${sport}${byParam}&offset=${offset}&page=${p}#recent`;
  const showEntryElevation = sport === "ride" || sport === "run";

  const currentUserId = session.user.id;

  return (
    <>
      <NavBar />
      <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
        <div className="mb-6 flex flex-col gap-3 sm:mb-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-2xl font-bold">Club Dashboard</h1>
            <div className="grid grid-cols-2 gap-2 text-sm sm:flex sm:w-auto">
              {PRIMARY_RANGES.map((r) => (
                <Link
                  key={r.key}
                  href={`/dashboard?range=${r.key}&sport=${sport}${byParam}`}
                  className={`rounded-full border px-3 py-2 text-center sm:py-1 ${
                    range === r.key ? "border-shark-700 bg-shark-700 text-white" : "border-gray-300 text-gray-600"
                  }`}
                >
                  {r.label}
                </Link>
              ))}
            </div>
          </div>
          {supportsOffset(range) && (
            <div className="flex flex-col items-center gap-2 text-sm sm:flex-row sm:gap-3">
              <div className="flex shrink-0 items-center gap-3">
                <Link
                  href={`/dashboard?range=${range}&sport=${sport}${byParam}&offset=${offset - 1}`}
                  className="whitespace-nowrap rounded-full border border-gray-300 px-3 py-1 text-gray-600"
                >
                  &larr; Prev
                </Link>
                {offset < 0 ? (
                  <Link
                    href={`/dashboard?range=${range}&sport=${sport}${byParam}&offset=${offset + 1}`}
                    className="whitespace-nowrap rounded-full border border-gray-300 px-3 py-1 text-gray-600"
                  >
                    Next &rarr;
                  </Link>
                ) : (
                  <span className="whitespace-nowrap rounded-full border border-gray-200 px-3 py-1 text-gray-300">
                    Next &rarr;
                  </span>
                )}
              </div>
              <span className="text-center font-medium sm:text-left">{label}</span>
            </div>
          )}
          {pastYears.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-gray-500">Browse a previous year:</span>
              {pastYears.map((y) => (
                <Link
                  key={y}
                  href={`/dashboard?range=${y}&sport=${sport}${byParam}`}
                  className={`rounded-full border px-3 py-1 ${
                    range === String(y) ? "border-shark-700 bg-shark-700 text-white" : "border-gray-300 text-gray-600"
                  }`}
                >
                  {y}
                </Link>
              ))}
            </div>
          )}
        </div>

        {new Date().getMonth() === 11 && (
          <Link
            href={`/year-in-review/${currentYear}`}
            className="mb-4 block rounded-lg border border-shark-700 bg-shark-700 p-4 text-center font-medium text-white hover:bg-shark-800"
          >
            Your {currentYear} year in review is ready &rarr;
          </Link>
        )}

        <section className="mb-6 rounded-lg border border-shark-200 bg-shark-50 p-3 sm:mb-8 sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-shark-800">Team Landshark — {label}</p>
            <Link
              href="/team"
              className="-my-2 flex min-h-11 shrink-0 items-center text-sm font-semibold text-shark-700 underline-offset-2 hover:underline"
            >
              Team trophies
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
            <div className="col-span-2 sm:col-span-1">
              <p className="text-2xl font-bold font-display tabular-nums text-shark-900">{formatDistance(teamDistanceMeters)}</p>
              <p className="text-xs text-shark-700">total distance</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-display tabular-nums text-shark-900">{formatCount(teamActivityCount)}</p>
              <p className="text-xs text-shark-700">activities</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-display tabular-nums text-shark-900">{formatCount(teamParticipantCount)}</p>
              <p className="text-xs text-shark-700">members active</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-display tabular-nums text-shark-900">{formatElevation(teamElevationMeters)}</p>
              <p className="text-xs text-shark-700">total elevation</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-display tabular-nums text-shark-900">{formatHours(teamMovingSeconds)}</p>
              <p className="text-xs text-shark-700">total hours</p>
            </div>
          </div>
          {canShareTotals && (
            <div className="mt-4 flex">
              <ShareTop5
                imageUrl={`/api/share/club-totals?range=${range}&offset=${offset}`}
                caption={totalsCaption}
                filename={`landshark-club-${range}-${since?.toISOString().slice(0, 10)}.png`}
                title={`Club totals - ${label}`}
                buttonLabel="Share club totals"
              />
            </div>
          )}
        </section>

        <section className="mb-8 sm:mb-10">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Leaderboard</h2>
            <div className="flex gap-2 text-sm">
              {SPORT_TABS.map((t) => (
                <Link
                  key={t.key}
                  href={`/dashboard?range=${range}&sport=${t.key}${t.key === "run" || t.key === "ride" ? byParam : ""}&offset=${offset}`}
                  className={`rounded-full border px-3 py-1 ${
                    sport === t.key ? "border-shark-700 bg-shark-700 text-white" : "border-gray-300 text-gray-600"
                  }`}
                >
                  {t.label}
                </Link>
              ))}
            </div>
          </div>
          {showAllShare && (
            <div className="mb-3 flex text-sm">
              <ShareTop5
                imageUrl={shareImageUrl}
                caption={shareCaption}
                filename={`landshark-top5-all-${range}.png`}
                title={shareTitle}
                buttonLabel="Share all disciplines"
              />
            </div>
          )}
          {shareSport && (
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
              {canRankByElevation ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-gray-500">Rank by:</span>
                  {[
                    {
                      key: "distance",
                      label: "Distance",
                      href: `/dashboard?range=${range}&sport=${sport}&offset=${offset}`,
                    },
                    {
                      key: "elevation",
                      label: "Climbing",
                      href: `/dashboard?range=${range}&sport=${sport}&by=elevation&offset=${offset}`,
                    },
                  ].map((o) => (
                    <Link
                      key={o.key}
                      href={o.href}
                      className={`rounded-full border px-3 py-1 ${
                        (o.key === "elevation") === rankByElevation
                          ? "border-shark-700 bg-shark-700 text-white"
                          : "border-gray-300 text-gray-600"
                      }`}
                    >
                      {o.label}
                    </Link>
                  ))}
                </div>
              ) : null}
              {leaderboard.length > 0 && (
                <ShareTop5
                  imageUrl={shareImageUrl}
                  caption={shareCaption}
                  filename={`landshark-top5-${sport}-${range}.png`}
                  title={shareTitle}
                />
              )}
            </div>
          )}
          <ol className="divide-y divide-gray-200 overflow-hidden rounded-lg border bg-white">
            {leaderboard.length === 0 && <li className="p-4 text-sm text-gray-500">No activity yet for {label}.</li>}
            {leaderboard.map((entry, i) => (
              <li key={entry.userId} className="flex items-center gap-3 p-3 sm:gap-4 sm:p-4">
                <span className="w-6 shrink-0 text-center font-display text-lg font-bold tabular-nums text-shark-700 sm:w-7">{i + 1}</span>
                <Avatar name={entry.name} image={entry.image} className="h-8 w-8 text-xs" />
                <div className="min-w-0 flex-1">
                  <Link href={`/members/${entry.userId}`} className="block truncate font-medium hover:underline">
                    {entry.name}
                  </Link>
                  {showEntryElevation && (
                    <p className="truncate text-xs text-gray-500">
                      {rankByElevation
                        ? formatDistance(entry.distanceMeters)
                        : `${formatElevation(entry.elevationMeters)} climbed`}
                    </p>
                  )}
                </div>
                <span className="hidden shrink-0 text-sm text-gray-500 sm:inline">{formatCount(entry.count)} activities</span>
                <span className="w-24 shrink-0 whitespace-nowrap text-right font-display text-base font-semibold tabular-nums sm:text-lg">
                  {rankByElevation ? formatElevation(entry.elevationMeters) : formatDistance(entry.distanceMeters)}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section id="recent" className="scroll-mt-4">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 className="text-lg font-semibold">Recent Activity — {label}</h2>
            {totalActivities > 0 && (
              <span className="text-sm text-gray-500">
                {(page - 1) * RECENT_PAGE_SIZE + 1}–{(page - 1) * RECENT_PAGE_SIZE + recentActivities.length} of{" "}
                {formatCount(totalActivities)}
              </span>
            )}
          </div>
          <ul className="space-y-3">
            {recentActivities.length === 0 && (
              <li className="rounded-lg border bg-white p-4 text-sm text-gray-500">
                Nothing here yet — activities show up as soon as members log them on Strava after connecting.
              </li>
            )}
            {recentActivities.map((activity) => (
              <li
                key={activity.id}
                className="flex items-start justify-between gap-3 rounded-lg border bg-white p-3 sm:items-center sm:p-4"
              >
                <Link href={`/activities/${activity.id}`} className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-medium hover:underline">
                    {activity.user.firstName} {activity.user.lastName} — {activity.name}
                  </p>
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
          {lastPage > 1 && (
            <nav aria-label="Recent activity pages" className="mt-4 flex items-center justify-between gap-2 text-sm">
              {page > 1 ? (
                <Link
                  href={recentHref(page - 1)}
                  className="whitespace-nowrap rounded-full border border-gray-300 px-4 py-2 text-gray-600"
                >
                  &larr; Newer
                </Link>
              ) : (
                <span className="whitespace-nowrap rounded-full border border-gray-200 px-4 py-2 text-gray-300">
                  &larr; Newer
                </span>
              )}
              <span className="text-gray-500">
                Page {formatCount(page)} of {formatCount(lastPage)}
              </span>
              {page < lastPage ? (
                <Link
                  href={recentHref(page + 1)}
                  className="whitespace-nowrap rounded-full border border-gray-300 px-4 py-2 text-gray-600"
                >
                  Older &rarr;
                </Link>
              ) : (
                <span className="whitespace-nowrap rounded-full border border-gray-200 px-4 py-2 text-gray-300">
                  Older &rarr;
                </span>
              )}
            </nav>
          )}
        </section>
      </main>
    </>
  );
}
