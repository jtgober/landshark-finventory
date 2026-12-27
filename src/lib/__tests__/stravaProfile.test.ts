import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const updateMany = vi.fn();
const update = vi.fn();
vi.mock("../prisma", () => ({ prisma: { user: { updateMany, update } } }));
vi.mock("../strava", () => ({
  STRAVA_API_BASE: "https://www.strava.com/api/v3",
  getValidAccessToken: vi.fn(async () => "token-123"),
}));

const { PROFILE_REFRESH_INTERVAL_MS, profileFields, refreshProfileIfStale } = await import("../stravaProfile");

const athlete = {
  firstname: "Nate",
  lastname: "Walker",
  profile: "https://cdn.example.com/new.jpg",
  city: "Louisville",
};
const now = new Date("2026-12-27T12:00:00Z");

describe("profileFields", () => {
  it("maps Strava's athlete fields to the User columns", () => {
    expect(profileFields(athlete)).toEqual({
      firstName: "Nate",
      lastName: "Walker",
      profileImageUrl: "https://cdn.example.com/new.jpg",
      city: "Louisville",
    });
  });
});

describe("refreshProfileIfStale", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    updateMany.mockReset();
    update.mockReset();
    fetchMock.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("claims the refresh only if the last check is over a day old", async () => {
    updateMany.mockResolvedValue({ count: 0 });
    expect(await refreshProfileIfStale("u1", now)).toBe(false);
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: "u1",
        OR: [
          { profileCheckedAt: null },
          { profileCheckedAt: { lt: new Date(now.getTime() - PROFILE_REFRESH_INTERVAL_MS) } },
        ],
      },
      data: { profileCheckedAt: now },
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it("reads the athlete from Strava with the member's token and saves it", async () => {
    updateMany.mockResolvedValue({ count: 1 });
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ id: 5000, ...athlete }), { status: 200 }));
    expect(await refreshProfileIfStale("u1", now)).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith("https://www.strava.com/api/v3/athlete", {
      headers: { Authorization: "Bearer token-123" },
    });
    expect(update).toHaveBeenCalledWith({ where: { id: "u1" }, data: profileFields(athlete) });
  });

  it("saves nothing when Strava refuses", async () => {
    updateMany.mockResolvedValue({ count: 1 });
    fetchMock.mockResolvedValue(new Response("Rate Limit Exceeded", { status: 429 }));
    await expect(refreshProfileIfStale("u1", now)).rejects.toThrow("429");
    expect(update).not.toHaveBeenCalled();
  });
});

describe("refreshProfileNow", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    updateMany.mockReset();
    update.mockReset();
    fetchMock.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("ignores the daily limit, saves the profile and reports a real photo", async () => {
    const { refreshProfileNow } = await import("../stravaProfile");
    fetchMock.mockResolvedValue(new Response(JSON.stringify(athlete), { status: 200 }));
    const result = await refreshProfileNow("u1", now);
    expect(updateMany).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { ...profileFields(athlete), profileCheckedAt: now },
    });
    expect(result.hasPhoto).toBe(true);
  });

  it("reports no photo when Strava sends its placeholder", async () => {
    const { refreshProfileNow } = await import("../stravaProfile");
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ ...athlete, profile: "avatar/athlete/large.png" }), { status: 200 }),
    );
    expect((await refreshProfileNow("u1", now)).hasPhoto).toBe(false);
  });

  it("raises Strava's status so the admin sees why", async () => {
    const { refreshProfileNow, StravaProfileError } = await import("../stravaProfile");
    fetchMock.mockResolvedValue(new Response("Unauthorized", { status: 401 }));
    const error = await refreshProfileNow("u1", now).catch((e) => e);
    expect(error).toBeInstanceOf(StravaProfileError);
    expect(error.status).toBe(401);
    expect(update).not.toHaveBeenCalled();
  });
});
