import { headers } from "next/headers";

/** The scheme and host the current request came in on, e.g. https://example.com. */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** This site's public address for links in captions and registrations (see `siteUrl`). */
export async function publicSiteUrl(): Promise<string> {
  const { siteUrl } = await import("./stravaSubscription");
  return siteUrl(await requestOrigin());
}
