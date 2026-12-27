import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { refreshProfileNow, StravaProfileError } from "@/lib/stravaProfile";

/** Admin: re-read one member's photo, name and city from Strava right now. */
export async function POST(req: Request) {
  const guard = await requireAdminApi();
  if ("error" in guard) return guard.error;

  const { userId } = (await req.json().catch(() => ({}))) as { userId?: unknown };
  if (typeof userId !== "string" || !userId) return NextResponse.json({ error: "userId is required" }, { status: 400 });

  const member = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!member) return NextResponse.json({ error: "Member not found." }, { status: 404 });

  try {
    const { hasPhoto, profileImageUrl } = await refreshProfileNow(userId);
    return NextResponse.json({ hasPhoto, profileImageUrl });
  } catch (err) {
    console.error("Admin profile refresh failed for user", userId, err);
    return NextResponse.json({ error: refreshErrorMessage(err) }, { status: 502 });
  }
}

function refreshErrorMessage(err: unknown): string {
  if (err instanceof StravaProfileError) {
    if (err.status === 429) return "Strava's rate limit was hit. Try again in 15 minutes.";
    if (err.status === 401 || err.status === 403) {
      return "Strava refused this member's access. They need to sign in to the site again.";
    }
    return `Strava returned an error (${err.status}). Try again later.`;
  }
  // getValidAccessToken throws a plain Error when Strava won't refresh the member's token (revoked access).
  if (err instanceof Error && err.message.startsWith("Strava token refresh failed")) {
    return "Strava refused this member's access. They need to sign in to the site again.";
  }
  return "Couldn't reach Strava. Try again later.";
}
