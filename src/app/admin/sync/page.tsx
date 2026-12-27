import Link from "next/link";
import { requireAdminPage } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import NavBar from "@/components/NavBar";
import RegisterSubscriptionButton from "@/components/RegisterSubscriptionButton";
import { requestOrigin } from "@/lib/requestOrigin";
import {
  fetchSubscription,
  siteUrl,
  syncProblems,
  webhookCallbackUrl,
  type StravaSubscription,
  type SyncProblem,
} from "@/lib/stravaSubscription";

const CLUB_TIME_ZONE = "America/Kentucky/Louisville";
const DAY_MS = 24 * 60 * 60 * 1000;

function formatWhen(date: Date): string {
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: CLUB_TIME_ZONE,
  });
}

function formatAgo(date: Date, now: Date): string {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

function ProblemText({ problem, now }: { problem: SyncProblem; now: Date }) {
  switch (problem.kind) {
    case "no-subscription":
      return (
        <>
          <p className="font-semibold">Strava isn&apos;t sending this site any activities.</p>
          <p className="mt-1">
            The subscription that tells Strava to send them is missing. Register it again below. Activities logged
            while it was missing won&apos;t arrive by themselves.
          </p>
        </>
      );
    case "wrong-callback":
      return (
        <>
          <p className="font-semibold">Strava is sending activities somewhere else.</p>
          <p className="mt-1 break-words">
            It sends them to {problem.actual}, but this site is {problem.expected}. Remove the old subscription with{" "}
            <code>npm run webhook:delete</code>, then register again here.
          </p>
        </>
      );
    case "unreadable":
      return (
        <>
          <p className="font-semibold">Couldn&apos;t check the subscription with Strava.</p>
          <p className="mt-1 break-words">{problem.detail}. Reload the page to try again.</p>
        </>
      );
    case "quiet":
      return (
        <>
          <p className="font-semibold">
            {problem.since
              ? `No new activities since ${formatWhen(problem.since)} (${formatAgo(problem.since, now)}).`
              : "No activities have arrived yet."}
          </p>
          <p className="mt-1">
            If the subscription looks right, this may just be a quiet spell. If members say activities are missing,
            check the webhook&apos;s function logs in Vercel.
          </p>
        </>
      );
  }
}

export default async function AdminSyncPage() {
  await requireAdminPage();
  const now = new Date();
  const expectedCallback = webhookCallbackUrl(siteUrl(await requestOrigin()));

  let subscription: StravaSubscription | null | undefined;
  let subscriptionError: string | undefined;
  try {
    subscription = await fetchSubscription();
  } catch (err) {
    console.error("Checking the Strava subscription failed", err);
    subscriptionError = err instanceof Error ? err.message : String(err);
  }

  const [latest, lastChange, pastDay, pastWeek] = await Promise.all([
    prisma.activity.findFirst({
      orderBy: { createdAt: "desc" },
      select: { createdAt: true, name: true, user: { select: { firstName: true, lastName: true } } },
    }),
    prisma.activity.aggregate({ _max: { updatedAt: true } }),
    prisma.activity.count({ where: { createdAt: { gte: new Date(now.getTime() - DAY_MS) } } }),
    prisma.activity.count({ where: { createdAt: { gte: new Date(now.getTime() - 7 * DAY_MS) } } }),
  ]);
  const lastUpdatedAt = lastChange._max.updatedAt;

  const problems = syncProblems({
    subscription,
    subscriptionError,
    expectedCallback,
    lastActivityAt: latest?.createdAt ?? null,
    now,
  });
  const latestBy = latest ? `${latest.user.firstName ?? ""} ${latest.user.lastName ?? ""}`.trim() || "a member" : "";

  return (
    <>
      <NavBar />
      <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
        <Link href="/admin" className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500">
          &larr; Back to admin
        </Link>
        <h1 className="text-2xl font-bold">Strava sync</h1>
        <p className="mb-6 mt-1 text-sm text-gray-500">
          Whether Strava is still sending this site members&apos; activities.
        </p>

        {problems.length === 0 ? (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-900">
            <p className="font-semibold">Syncing normally.</p>
            <p className="mt-1">Strava is sending activities to this site, and new ones arrived recently.</p>
          </div>
        ) : (
          <ul className="mb-6 space-y-3">
            {problems.map((problem) => (
              <li
                key={problem.kind}
                className={`rounded-lg border p-4 text-sm ${
                  problem.kind === "quiet"
                    ? "border-amber-200 bg-amber-50 text-amber-900"
                    : "border-red-200 bg-red-50 text-red-900"
                }`}
              >
                <ProblemText problem={problem} now={now} />
                {problem.kind === "no-subscription" && <RegisterSubscriptionButton />}
              </li>
            ))}
          </ul>
        )}

        <section className="mb-6 rounded-lg border bg-white p-4">
          <h2 className="mb-3 text-lg font-semibold">Activities received</h2>
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[max-content_1fr]">
            <dt className="text-gray-500">Latest new activity</dt>
            <dd>
              {latest ? (
                <>
                  {formatAgo(latest.createdAt, now)}: &ldquo;{latest.name}&rdquo; by {latestBy}
                  <span className="block text-gray-500">{formatWhen(latest.createdAt)}</span>
                </>
              ) : (
                "None yet"
              )}
            </dd>
            <dt className="text-gray-500">Latest edit from Strava</dt>
            <dd>{lastUpdatedAt ? `${formatAgo(lastUpdatedAt, now)} (${formatWhen(lastUpdatedAt)})` : "None yet"}</dd>
            <dt className="text-gray-500">New in the past day</dt>
            <dd>{pastDay.toLocaleString("en-US")}</dd>
            <dt className="text-gray-500">New in the past 7 days</dt>
            <dd>{pastWeek.toLocaleString("en-US")}</dd>
          </dl>
        </section>

        <section className="rounded-lg border bg-white p-4">
          <h2 className="mb-3 text-lg font-semibold">Strava subscription</h2>
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[max-content_1fr]">
            <dt className="text-gray-500">Status</dt>
            <dd>{subscription ? "Registered" : subscription === null ? "Missing" : "Couldn't check"}</dd>
            {subscription && (
              <>
                <dt className="text-gray-500">Sends to</dt>
                <dd className="break-all">{subscription.callback_url}</dd>
                {subscription.created_at && (
                  <>
                    <dt className="text-gray-500">Registered on</dt>
                    <dd>{formatWhen(new Date(subscription.created_at))}</dd>
                  </>
                )}
              </>
            )}
            <dt className="text-gray-500">This site expects</dt>
            <dd className="break-all">{expectedCallback}</dd>
          </dl>
        </section>
      </main>
    </>
  );
}
