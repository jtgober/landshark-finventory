import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { renderCombinedCard, renderShareCard, type CombinedRenderInput, type RenderInput } from "../renderShareCard";
import { cardSafeName, initialsOf, type CardRow } from "../shareCard";

// A real WebP file labelled as a JPEG: exactly what made the renderer throw "Invalid JPEG".
const WEBP_AS_JPEG =
  "data:image/jpeg;base64,UklGRlIAAABXRUJQVlA4IEYAAAAQBACdASpAAEAAPm02mEkkIyKhIggAgA2JaQB2APwAACDQri2IXGAUQAD+6zb///OJY6nd3Z///NgQM0PnpFa4mPUcAAAA";

// An 8x8 blue PNG: a valid photo.
const TINY_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFElEQVR4nGOUc1/MgA0wYRUdtBIA0rMBGH3XCasAAAAASUVORK5CYII=";

const fontFile = readFileSync(new URL("../../../public/fonts/LiberationSans-Bold.ttf", import.meta.url));
const font = fontFile.buffer.slice(fontFile.byteOffset, fontFile.byteOffset + fontFile.byteLength) as ArrayBuffer;

const row = (rank: number, extra: Partial<CardRow> = {}): CardRow => ({
  rank,
  name: "Test P.",
  value: "10.0 mi",
  avatar: null,
  initials: "TP",
  ...extra,
});
const input = (rows: CardRow[], extra: Partial<RenderInput> = {}): RenderInput => ({
  title: "Top 5 Runners",
  subtitle: "This Month",
  rows,
  logo: null,
  font,
  siteHost: "example.app",
  ...extra,
});
const isPng = (buf: ArrayBuffer) => Buffer.from(buf).subarray(0, 8).toString("hex") === "89504e470d0a1a0a";

describe("cardSafeName", () => {
  it("keeps ordinary names, accents, and Cyrillic and Greek letters", () => {
    expect(cardSafeName("Corey A.")).toBe("Corey A.");
    expect(cardSafeName("José Müller Ñ.")).toBe("José Müller Ñ.");
    expect(cardSafeName("Борис Ж.")).toBe("Борис Ж.");
    expect(cardSafeName("Ελένη Κ.")).toBe("Ελένη Κ.");
    expect(cardSafeName("Mary-Jane O'Neil")).toBe("Mary-Jane O'Neil");
  });

  it("drops emoji and scripts the bundled font can't draw", () => {
    expect(cardSafeName("Rachel 🏃‍♀️ S.")).toBe("Rachel S.");
    expect(cardSafeName("Kay ❤️ T.")).toBe("Kay T.");
    expect(cardSafeName("山田 Taro")).toBe("Taro");
  });

  it("falls back to Club Member when nothing is left", () => {
    expect(cardSafeName("🏃🏃")).toBe("Club Member");
    expect(cardSafeName("")).toBe("Club Member");
    expect(cardSafeName("   ")).toBe("Club Member");
  });

  it("makes initials from what is left", () => {
    expect(initialsOf("Corey A.")).toBe("CA");
    expect(initialsOf("Cher")).toBe("CH");
    expect(initialsOf("")).toBe("?");
  });
});

describe("renderShareCard", () => {
  it("draws a full PNG", async () => {
    const result = await renderShareCard(input([row(1), row(2), row(3), row(4), row(5)]));
    expect(result.degraded).toBeNull();
    expect(isPng(result.png)).toBe(true);
    expect(result.png.byteLength).toBeGreaterThan(5000);
  });

  it("draws with a single member", async () => {
    const result = await renderShareCard(input([row(1)]));
    expect(isPng(result.png)).toBe(true);
  });

  it("still produces the card, without photos, when a photo breaks the renderer", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await renderShareCard(input([row(1, { avatar: WEBP_AS_JPEG }), row(2)]));
    expect(result.degraded).toBe("no-photos");
    expect(isPng(result.png)).toBe(true);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("draws without the custom font or logo", async () => {
    const result = await renderShareCard(input([row(1), row(2)], { font: null, logo: null }));
    expect(isPng(result.png)).toBe(true);
  });
});

describe("renderCombinedCard", () => {
  const rows = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      rank: i + 1,
      name: `Member ${i + 1}`,
      value: "10.0 mi",
      avatar: null as string | null,
      initials: "M",
    }));
  const combined = (extra: Partial<CombinedRenderInput> = {}): CombinedRenderInput => ({
    title: "Top 5 by Discipline",
    subtitle: "This Week",
    sections: [
      { label: "RUN", rows: rows(5) },
      { label: "BIKE", rows: rows(5) },
      { label: "SWIM", rows: rows(5) },
    ],
    logo: null,
    font,
    siteHost: "example.app",
    ...extra,
  });

  it("draws one PNG with all three disciplines", async () => {
    const result = await renderCombinedCard(combined());
    expect(result.degraded).toBeNull();
    expect(isPng(result.png)).toBe(true);
    expect(result.png.byteLength).toBeGreaterThan(5000);
  });

  it("copes with empty and short disciplines", async () => {
    const result = await renderCombinedCard(
      combined({
        sections: [
          { label: "RUN", rows: rows(2) },
          { label: "BIKE", rows: [] },
          { label: "SWIM", rows: rows(1) },
        ],
      }),
    );
    expect(isPng(result.png)).toBe(true);
  });

  it("draws without the custom font or logo", async () => {
    const result = await renderCombinedCard(combined({ font: null, logo: null }));
    expect(isPng(result.png)).toBe(true);
  });

  it("draws members' photos", async () => {
    const withPhoto = rows(5).map((r, i) => (i === 0 ? { ...r, avatar: TINY_PNG } : r));
    const result = await renderCombinedCard(
      combined({
        sections: [
          { label: "RUN", rows: withPhoto },
          { label: "BIKE", rows: rows(5) },
          { label: "SWIM", rows: rows(5) },
        ],
      }),
    );
    expect(result.degraded).toBeNull();
    expect(isPng(result.png)).toBe(true);
  });

  it("falls back to initials when a photo breaks the render", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = rows(5).map((r, i) => (i === 0 ? { ...r, avatar: WEBP_AS_JPEG } : r));
    const result = await renderCombinedCard(
      combined({
        sections: [
          { label: "RUN", rows: broken },
          { label: "BIKE", rows: rows(5) },
          { label: "SWIM", rows: rows(5) },
        ],
      }),
    );
    expect(result.degraded).toBe("no-photos");
    expect(isPng(result.png)).toBe(true);
    spy.mockRestore();
  });
});

describe("renderClubYearCard", () => {
  it("draws the club year card as a PNG", async () => {
    const { renderClubYearCard } = await import("../renderShareCard");
    const { clubYearCardData, summarizeClubYear } = await import("../clubYear");
    const review = summarizeClubYear(
      [
        {
          userId: "u",
          sportType: "Run",
          distanceMeters: 10000,
          movingTimeSeconds: 3000,
          totalElevationGain: 50,
          startDateLocal: new Date("2026-05-01T07:00:00Z"),
        },
      ],
      { year: 2026, kudosGiven: 0, raceStarts: 0, now: new Date("2027-01-02T00:00:00Z") },
    );
    const { png, degraded } = await renderClubYearCard({
      data: { ...clubYearCardData(review), totalMiles: "1,234,567" },
      logo: null,
      font: null,
      siteHost: "club.example",
    });
    expect(degraded).toBeNull();
    expect(new Uint8Array(png).slice(1, 4)).toEqual(new Uint8Array([0x50, 0x4e, 0x47]));
  });
});
