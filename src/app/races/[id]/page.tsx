import Link from "next/link";
import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { activitySummary, formatRaceDate } from "@/lib/format";
import { raceDayEffortsByMember, raceDayHasStarted, raceDayWindow, type RaceDayActivity } from "@/lib/raceDay";

type RaceDayEffort = RaceDayActivity & { id: string };
import NavBar from "@/components/NavBar";
import Avatar from "@/components/Avatar";
import RaceSignupButton from "@/components/RaceSignupButton";

export default async function RaceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/");

  const { id } = await params;

  const race = await prisma.race.findUnique({
    where: { id },
    include: { signups: { include: { user: true } } },
  });
  if (!race) notFound();

  const currentUserId = session.user.id;

  // After race day starts, show each signed-up member's race-day activities, matched by date with no input from them.
  const raceDay = raceDayHasStarted(race.date, new Date());
  const efforts: ReturnType<typeof raceDayEffortsByMember<RaceDayEffort>> = raceDay
    ? raceDayEffortsByMember(
        await prisma.activity.findMany({
          where: { userId: { in: race.signups.map((s) => s.userId) }, startDateLocal: raceDayWindow(race.date) },
          select: {
            id: true,
            userId: true,
            sportType: true,
            distanceMeters: true,
            movingTimeSeconds: true,
            startDateLocal: true,
          },
        }),
      )
    : new Map();
  // Members with results first; otherwise keep signup order.
  const signups = [...race.signups].sort(
    (a, b) => Number(efforts.has(b.userId)) - Number(efforts.has(a.userId)),
  );

  return (
    <>
      <NavBar />
      <main className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
        <Link href="/races" className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500">
          &larr; Back to race calendar
        </Link>

        <div className="mb-6 rounded-lg border bg-white p-4 sm:p-6">
          <h1 className="mb-1 text-xl font-bold sm:text-2xl">{race.name}</h1>
          <p className="mb-4 text-sm text-gray-500">
            {formatRaceDate(race.date)}
            {race.location ? ` · ${race.location}` : ""}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <RaceSignupButton
              raceId={race.id}
              initialCount={race.signups.length}
              initialGiven={race.signups.some((s) => s.userId === currentUserId)}
            />
            {race.raceUrl && (
              <a
                href={race.raceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-shark-700"
              >
                Official race page &rarr;
              </a>
            )}
          </div>
        </div>

        <section>
          <h2 className="mb-3 text-lg font-semibold">
            {raceDay ? "Who Signed Up" : "Who’s Racing"} ({race.signups.length})
          </h2>
          {raceDay && race.signups.length > 0 && (
            <p className="-mt-2 mb-3 text-sm text-gray-500">
              Activities members logged on Strava on race day show up here by themselves.
            </p>
          )}
          {race.signups.length === 0 ? (
            <p className="rounded-lg border bg-white p-4 text-sm text-gray-500">
              No one&apos;s signed up yet — be the first.
            </p>
          ) : (
            <ul className="divide-y divide-gray-200 overflow-hidden rounded-lg border bg-white">
              {signups.map((signup) => {
                const name = `${signup.user.firstName ?? ""} ${signup.user.lastName ?? ""}`.trim() || "Club Member";
                const memberEfforts = efforts.get(signup.userId) ?? [];
                return (
                  <li key={signup.id} className="flex items-start gap-3 p-3 sm:p-4">
                    <Link href={`/members/${signup.userId}`} className="shrink-0" tabIndex={-1} aria-hidden="true">
                      <Avatar name={name} image={signup.user.profileImageUrl} className="h-10 w-10 text-sm" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/members/${signup.userId}`}
                        className="flex min-h-10 items-center truncate font-medium hover:underline"
                      >
                        {name}
                      </Link>
                      {memberEfforts.length > 0 && (
                        <ul className="mt-1 space-y-1">
                          {memberEfforts.map((a) => (
                            <li key={a.id}>
                              <Link
                                href={`/activities/${a.id}`}
                                className="text-sm font-medium text-shark-700 underline-offset-2 hover:underline"
                              >
                                {activitySummary(a.sportType, a.distanceMeters, a.movingTimeSeconds)}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
