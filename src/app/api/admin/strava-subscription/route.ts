import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { requestOrigin } from "@/lib/requestOrigin";
import { createSubscription, fetchSubscription, siteUrl, webhookCallbackUrl } from "@/lib/stravaSubscription";

/** Admin: register this site with Strava again when the subscription has gone missing. */
export async function POST() {
  const guard = await requireAdminApi();
  if ("error" in guard) return guard.error;

  const callbackUrl = webhookCallbackUrl(siteUrl(await requestOrigin()));
  try {
    const existing = await fetchSubscription();
    if (existing) {
      return NextResponse.json(
        { error: `Strava already has a subscription, pointing at ${existing.callback_url}. Reload the page.` },
        { status: 409 },
      );
    }
    const created = await createSubscription(callbackUrl);
    return NextResponse.json({ id: created.id, callbackUrl });
  } catch (err) {
    console.error("Registering the Strava subscription failed", err);
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: `Strava didn't accept the registration. ${detail}` }, { status: 502 });
  }
}
