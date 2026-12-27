import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSubscription,
  fetchSubscription,
  QUIET_WARNING_MS,
  siteUrl,
  syncProblems,
  webhookCallbackUrl,
} from "../stravaSubscription";

const now = new Date("2026-12-27T12:00:00Z");
const expected = "https://club.example/api/strava/webhook";
const sub = { id: 7, callback_url: expected };
const recent = new Date(now.getTime() - 60 * 60 * 1000);

describe("webhookCallbackUrl and siteUrl", () => {
  it("joins the site address and the webhook path without doubling slashes", () => {
    expect(webhookCallbackUrl("https://club.example/")).toBe(expected);
  });

  it("prefers APP_URL, then NEXTAUTH_URL, then the request's address", () => {
    vi.stubEnv("APP_URL", "");
    vi.stubEnv("NEXTAUTH_URL", "");
    expect(siteUrl("https://from-request.example")).toBe("https://from-request.example");
    vi.stubEnv("NEXTAUTH_URL", "https://auth.example/");
    expect(siteUrl("https://from-request.example")).toBe("https://auth.example");
    vi.stubEnv("APP_URL", "https://app.example");
    expect(siteUrl("https://from-request.example")).toBe("https://app.example");
    vi.unstubAllEnvs();
  });
});

describe("syncProblems", () => {
  const base = { subscription: sub, expectedCallback: expected, lastActivityAt: recent, now };

  it("is empty when the subscription points here and activities are arriving", () => {
    expect(syncProblems(base)).toEqual([]);
  });

  it("flags a missing subscription", () => {
    expect(syncProblems({ ...base, subscription: null })).toEqual([{ kind: "no-subscription" }]);
  });

  it("flags a subscription that sends somewhere else", () => {
    const other = { ...sub, callback_url: "https://old.example/api/strava/webhook" };
    expect(syncProblems({ ...base, subscription: other })).toEqual([
      { kind: "wrong-callback", actual: other.callback_url, expected },
    ]);
  });

  it("says when Strava couldn't be asked", () => {
    expect(syncProblems({ ...base, subscription: undefined, subscriptionError: "Strava returned 500" })).toEqual([
      { kind: "unreadable", detail: "Strava returned 500" },
    ]);
  });

  it("warns after two quiet days, not before", () => {
    const edge = new Date(now.getTime() - QUIET_WARNING_MS);
    expect(syncProblems({ ...base, lastActivityAt: edge })).toEqual([]);
    const older = new Date(edge.getTime() - 1);
    expect(syncProblems({ ...base, lastActivityAt: older })).toEqual([{ kind: "quiet", since: older }]);
    expect(syncProblems({ ...base, lastActivityAt: null })).toEqual([{ kind: "quiet", since: null }]);
  });

  it("lists a subscription problem before quiet days", () => {
    expect(syncProblems({ ...base, subscription: null, lastActivityAt: null }).map((p) => p.kind)).toEqual([
      "no-subscription",
      "quiet",
    ]);
  });
});

describe("Strava subscription requests", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
    vi.stubEnv("STRAVA_CLIENT_ID", "123");
    vi.stubEnv("STRAVA_CLIENT_SECRET", "secret");
    vi.stubEnv("STRAVA_WEBHOOK_VERIFY_TOKEN", "verify");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("returns the subscription, or null when Strava lists none", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify([sub]), { status: 200 }));
    expect(await fetchSubscription()).toEqual(sub);
    fetchMock.mockResolvedValueOnce(new Response("[]", { status: 200 }));
    expect(await fetchSubscription()).toBeNull();
    expect(String(fetchMock.mock.calls[0][0])).toContain("client_id=123");
  });

  it("throws when Strava refuses the listing", async () => {
    fetchMock.mockResolvedValueOnce(new Response("Bad", { status: 401 }));
    await expect(fetchSubscription()).rejects.toThrow("401");
  });

  it("says plainly when Strava can't be reached", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(fetchSubscription()).rejects.toThrow("Strava didn't answer");
  });

  it("registers with form data and the verify token", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ id: 9 }), { status: 201 }));
    expect(await createSubscription(expected)).toEqual({ id: 9 });
    const [, init] = fetchMock.mock.calls[0];
    const body = init.body as URLSearchParams;
    expect(body.get("callback_url")).toBe(expected);
    expect(body.get("verify_token")).toBe("verify");
  });

  it("passes Strava's reason through when registration fails", async () => {
    fetchMock.mockResolvedValueOnce(new Response('{"message":"callback url not verifiable"}', { status: 400 }));
    await expect(createSubscription(expected)).rejects.toThrow("not verifiable");
  });
});
