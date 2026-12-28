import { describe, expect, it } from "vitest";
import { clubNow, summarizeCharts, weekStart } from "../clubCharts";

const a = (local: string, hours = 1) => ({ startDateLocal: new Date(`${local}Z`), movingTimeSeconds: hours * 3600 });
const monday = (iso: string) => new Date(weekStart(new Date(`${iso}Z`))).toISOString().slice(0, 10);

describe("clubNow", () => {
  it("reads the Louisville wall clock, in winter and summer", () => {
    expect(clubNow(new Date("2027-01-01T02:00:00Z")).toISOString()).toBe("2026-12-31T21:00:00.000Z");
    expect(clubNow(new Date("2026-07-01T04:00:00Z")).toISOString()).toBe("2026-07-01T00:00:00.000Z");
  });
});

describe("weekStart", () => {
  it("runs Monday to Sunday", () => {
    expect(monday("2026-12-21T00:00:00")).toBe("2026-12-21");
    expect(monday("2026-12-27T23:59:59")).toBe("2026-12-21");
    expect(monday("2026-12-28T00:00:00")).toBe("2026-12-28");
  });
});

describe("summarizeCharts", () => {
  it("compares the last full week with the one before, leaving out the week in progress", () => {
    const now = new Date("2026-12-30T17:00:00Z"); // a Wednesday
    const { week } = summarizeCharts(
      [
        a("2026-12-13T23:59:59", 50), // too old
        a("2026-12-14T00:00:00", 2),
        a("2026-12-20T23:59:59", 3),
        a("2026-12-21T00:00:00", 4),
        a("2026-12-27T23:59:59", 5),
        a("2026-12-28T00:00:00", 60), // this week
      ],
      2026,
      now,
    );
    expect(week).toEqual({ label: "Dec 21 to Dec 27", hours: [4, 0, 0, 0, 0, 0, 5], previous: [2, 0, 0, 0, 0, 0, 3] });
  });

  it("reports a week that crosses New Year", () => {
    const { week, months } = summarizeCharts([a("2026-12-28T06:00:00", 2), a("2027-01-03T06:00:00", 3)], 2027, new Date("2027-01-05T17:00:00Z"));
    expect(week?.label).toBe("Dec 28 to Jan 3");
    expect(week?.hours).toEqual([2, 0, 0, 0, 0, 0, 3]);
    expect(months).toEqual([3]);
  });

  it("splits hours by year and month, and stops at the current month", () => {
    const data = summarizeCharts([a("2026-01-31T23:30:00", 2), a("2026-03-01T06:00:00", 1.5), a("2025-03-01T06:00:00", 4)], 2026, new Date("2026-03-10T17:00:00Z"));
    expect(data.months).toEqual([2, 0, 1.5]);
    expect(data.lastYearMonths).toEqual([0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it("gives a past year twelve months and no weekly report, and null when the year before is empty", () => {
    const data = summarizeCharts([a("2026-05-01T06:00:00")], 2026, new Date("2027-02-01T17:00:00Z"));
    expect(data.months).toHaveLength(12);
    expect(data.week).toBeNull();
    expect(data.lastYearMonths).toBeNull();
  });

  it("counts start hours for the chosen year only", () => {
    const { startHours } = summarizeCharts([a("2026-05-01T06:59:00"), a("2026-06-01T06:00:00"), a("2026-06-01T23:00:00"), a("2025-06-01T12:00:00")], 2026, new Date("2026-07-01T17:00:00Z"));
    expect(startHours).toHaveLength(24);
    expect([startHours[6], startHours[23], startHours[12]]).toEqual([2, 1, 0]);
  });
});
