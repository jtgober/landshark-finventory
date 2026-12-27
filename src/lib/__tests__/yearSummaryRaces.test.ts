import { beforeEach, describe, expect, it, vi } from "vitest";

const raceSignupCount = vi.fn();
vi.mock("../prisma", () => ({
  prisma: {
    activity: { findMany: vi.fn().mockResolvedValue([]) },
    kudos: { count: vi.fn().mockResolvedValue(0) },
    raceSignup: { count: (args: unknown) => raceSignupCount(args) },
    userAchievement: { count: vi.fn().mockResolvedValue(0) },
  },
}));

describe("computeLiveSummary race counts", () => {
  beforeEach(() => raceSignupCount.mockReset());

  it("counts signed-up races in the year, and the ones whose date has passed", async () => {
    const { computeLiveSummary } = await import("../yearSummaryDb");
    raceSignupCount.mockResolvedValueOnce(3).mockResolvedValueOnce(2);
    const now = new Date("2026-12-27T12:00:00Z");

    const summary = await computeLiveSummary("u1", 2026, now);

    expect(summary.racesEntered).toBe(3);
    expect(summary.racesCompleted).toBe(2);
    const yearStart = new Date("2026-01-01T00:00:00Z");
    const yearEnd = new Date("2027-01-01T00:00:00Z");
    expect(raceSignupCount).toHaveBeenNthCalledWith(1, {
      where: { userId: "u1", race: { date: { gte: yearStart, lt: yearEnd } } },
    });
    expect(raceSignupCount).toHaveBeenNthCalledWith(2, {
      where: { userId: "u1", race: { date: { gte: yearStart, lt: yearEnd, lte: now } } },
    });
  });
});
