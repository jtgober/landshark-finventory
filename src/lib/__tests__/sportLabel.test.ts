import { describe, expect, it } from "vitest";
import { sportTypeLabel } from "../sport";
import { activitySummary } from "../format";

describe("sportTypeLabel", () => {
  it("splits Strava's sport types into plain words", () => {
    expect(sportTypeLabel("Run")).toBe("Run");
    expect(sportTypeLabel("VirtualRide")).toBe("Virtual ride");
    expect(sportTypeLabel("WeightTraining")).toBe("Weight training");
    expect(sportTypeLabel("OpenWaterSwim")).toBe("Open water swim");
  });

  it("uses hand-written names where splitting reads badly", () => {
    expect(sportTypeLabel("EBikeRide")).toBe("E-bike ride");
    expect(sportTypeLabel("HighIntensityIntervalTraining")).toBe("HIIT");
  });
});

describe("activitySummary", () => {
  it("shows sport, distance and time", () => {
    expect(activitySummary("VirtualRide", 1609.34 * 21, 5640)).toBe("Virtual ride · 21.0 mi · 1h 34m");
  });

  it("leaves out distance for activities without one", () => {
    expect(activitySummary("WeightTraining", 0, 3600)).toBe("Weight training · 1h 0m");
  });
});
