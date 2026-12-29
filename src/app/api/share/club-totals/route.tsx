import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { clubTotalsCardData, dailyMeters, isTotalsRange, sumClubTotals } from "@/lib/clubTotals";
import { parseOffset, rangeWindow } from "@/lib/dateRange";
import { prisma } from "@/lib/prisma";
import { renderClubCard } from "@/lib/renderShareCard";
import { loadCardFont, loadLogo } from "@/lib/shareAssets";

/** The whole club's week or month as a shareable PNG: /api/share/club-totals?range=week&offset=-1 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const params = req.nextUrl.searchParams;
    const range = params.get("range");
    if (!isTotalsRange(range)) return NextResponse.json({ error: "range must be week or month" }, { status: 400 });

    const now = new Date();
    const { since, until } = rangeWindow(range, parseOffset(params.get("offset") ?? undefined, range), now);
    if (!since || !until) throw new Error(`no window for ${range}`);

    const activities = await prisma.activity.findMany({
      where: { startDateLocal: { gte: since, lt: until } },
      select: {
        userId: true,
        sportType: true,
        startDateLocal: true,
        distanceMeters: true,
        movingTimeSeconds: true,
        totalElevationGain: true,
      },
    });
    if (activities.length === 0) return NextResponse.json({ error: "no activity in this period" }, { status: 404 });

    const totals = sumClubTotals(activities.map((a) => ({ ...a, elevationMeters: a.totalElevationGain, count: 1 })));
    const longestMeters = activities.reduce((max, a) => Math.max(max, a.distanceMeters), 0);
    const origin = req.nextUrl.origin;
    const [logo, font] = await Promise.all([loadLogo(origin), loadCardFont(origin)]);
    const { png, degraded } = await renderClubCard({
      data: clubTotalsCardData(totals, dailyMeters(activities, since, until), longestMeters, { range, since, until, now }),
      logo,
      font,
      siteHost: origin.replace(/^https?:\/\//, ""),
    });
    return new Response(png, {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": degraded ? "no-store" : "private, max-age=60",
        ...(degraded ? { "X-Share-Card-Degraded": degraded } : {}),
      },
    });
  } catch (error) {
    console.error("Club totals card route failed", error);
    const detail = (error instanceof Error ? error.message : String(error)).slice(0, 160);
    return NextResponse.json({ error: "Couldn't draw the card", detail }, { status: 500 });
  }
}
