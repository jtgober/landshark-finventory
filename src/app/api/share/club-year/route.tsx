import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { clubYearCardData } from "@/lib/clubYear";
import { loadClubYearReview } from "@/lib/clubYearDb";
import { renderClubYearCard } from "@/lib/renderShareCard";
import { loadCardFont, loadLogo } from "@/lib/shareAssets";

const FIRST_YEAR = 2026;

/** The whole club's Year in Review as a shareable PNG: /api/share/club-year?year=2026 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const now = new Date();
    const year = Number(req.nextUrl.searchParams.get("year") ?? now.getUTCFullYear());
    if (!Number.isInteger(year) || year < FIRST_YEAR || year > now.getUTCFullYear()) {
      return NextResponse.json(
        { error: `year must be between ${FIRST_YEAR} and ${now.getUTCFullYear()}` },
        { status: 400 },
      );
    }

    const review = await loadClubYearReview(year, now);
    if (review.activities === 0) return NextResponse.json({ error: "no activity in this year" }, { status: 404 });

    const origin = req.nextUrl.origin;
    const [logo, font] = await Promise.all([loadLogo(origin), loadCardFont(origin)]);
    const { png, degraded } = await renderClubYearCard({
      data: clubYearCardData(review),
      logo,
      font,
      siteHost: origin.replace(/^https?:\/\//, ""),
    });
    return new Response(png, {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": degraded ? "no-store" : "private, max-age=300",
        ...(degraded ? { "X-Share-Card-Degraded": degraded } : {}),
      },
    });
  } catch (error) {
    console.error("Club year card route failed", error);
    const detail = (error instanceof Error ? error.message : String(error)).slice(0, 160);
    return NextResponse.json({ error: "Couldn't draw the card", detail }, { status: 500 });
  }
}
