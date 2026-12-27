import { STRAVA_API_BASE } from "./strava";

/**
 * Strava's push subscription: the one registration (per Strava app) that makes Strava call this site whenever a
 * member's activity changes. If it goes missing, activities silently stop arriving.
 */
export interface StravaSubscription {
  id: number;
  callback_url: string;
  created_at?: string;
  updated_at?: string;
}

const SUBSCRIPTIONS_URL = `${STRAVA_API_BASE}/push_subscriptions`;

/** fetch, with a network failure (Strava down or unreachable) turned into a message an admin can read. */
async function callStrava(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (err) {
    throw new Error("Strava didn't answer", { cause: err });
  }
}

/** The address Strava should call for this site. */
export function webhookCallbackUrl(siteUrl: string): string {
  return `${siteUrl.trim().replace(/\/+$/, "")}/api/strava/webhook`;
}

function appCredentials() {
  const clientId = process.env.STRAVA_CLIENT_ID?.trim();
  const clientSecret = process.env.STRAVA_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) throw new Error("STRAVA_CLIENT_ID and STRAVA_CLIENT_SECRET must be set.");
  return { clientId, clientSecret };
}

/** Reads the app's current subscription from Strava; `null` when there is none. */
export async function fetchSubscription(): Promise<StravaSubscription | null> {
  const { clientId, clientSecret } = appCredentials();
  const params = new URLSearchParams({ client_id: clientId, client_secret: clientSecret });
  const res = await callStrava(`${SUBSCRIPTIONS_URL}?${params}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Strava returned ${res.status} when listing subscriptions: ${await res.text()}`);
  const list = (await res.json()) as StravaSubscription[];
  return list[0] ?? null;
}

/**
 * Registers this site with Strava. Strava checks the address by calling it (the webhook's GET handler answers with
 * the verify token) before it replies, so the site must already be deployed at `callbackUrl`.
 */
export async function createSubscription(callbackUrl: string): Promise<StravaSubscription> {
  const { clientId, clientSecret } = appCredentials();
  const verifyToken = process.env.STRAVA_WEBHOOK_VERIFY_TOKEN?.trim();
  if (!verifyToken) throw new Error("STRAVA_WEBHOOK_VERIFY_TOKEN must be set.");

  // Strava wants form data here; JSON gets a bare 400.
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    callback_url: callbackUrl,
    verify_token: verifyToken,
  });
  const res = await callStrava(SUBSCRIPTIONS_URL, { method: "POST", body, cache: "no-store" });
  const text = await res.text();
  if (!res.ok) throw new Error(`Strava returned ${res.status}: ${text}`);
  return JSON.parse(text) as StravaSubscription;
}

export const QUIET_WARNING_MS = 2 * 24 * 60 * 60 * 1000;

export type SyncProblem =
  | { kind: "no-subscription" }
  | { kind: "wrong-callback"; actual: string; expected: string }
  | { kind: "unreadable"; detail: string }
  | { kind: "quiet"; since: Date | null };

/**
 * What's wrong with syncing, most serious first; empty when healthy. `subscription` is `undefined` when Strava
 * couldn't be asked. A club this size logs activities every day, so two quiet days are worth a look even when the
 * subscription looks right.
 */
export function syncProblems(input: {
  subscription: StravaSubscription | null | undefined;
  subscriptionError?: string;
  expectedCallback: string;
  lastActivityAt: Date | null;
  now: Date;
}): SyncProblem[] {
  const problems: SyncProblem[] = [];
  if (input.subscription === undefined) {
    problems.push({ kind: "unreadable", detail: input.subscriptionError ?? "unknown error" });
  } else if (input.subscription === null) {
    problems.push({ kind: "no-subscription" });
  } else if (input.subscription.callback_url !== input.expectedCallback) {
    problems.push({ kind: "wrong-callback", actual: input.subscription.callback_url, expected: input.expectedCallback });
  }
  const quietFor = input.lastActivityAt ? input.now.getTime() - input.lastActivityAt.getTime() : Infinity;
  if (quietFor > QUIET_WARNING_MS) problems.push({ kind: "quiet", since: input.lastActivityAt });
  return problems;
}

/** This site's public address: APP_URL, then NEXTAUTH_URL, then the address the request came in on. */
export function siteUrl(requestOrigin: string): string {
  return (process.env.APP_URL?.trim() || process.env.NEXTAUTH_URL?.trim() || requestOrigin).replace(/\/+$/, "");
}
