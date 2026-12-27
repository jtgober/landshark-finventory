import { readFile } from "node:fs/promises";
import { join } from "node:path";

const ASSET_TIMEOUT_MS = 4000;

/** A file from /public, fetched from our own site, falling back to disk; null (with a log line) if both fail. */
export async function loadAsset(path: string, origin: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(ASSET_TIMEOUT_MS) });
    if (res.ok) return await res.arrayBuffer();
    console.warn(`Share card: ${path} returned ${res.status} from ${origin}`);
  } catch (error) {
    console.warn(`Share card: couldn't fetch ${path} from ${origin}`, error);
  }
  try {
    const bytes = await readFile(join(process.cwd(), "public", path));
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  } catch (error) {
    console.warn(`Share card: couldn't read ${path} from disk`, error);
    return null;
  }
}

/** The club logo as a data: URL for share cards, or null. */
export async function loadLogo(origin: string): Promise<string | null> {
  const bytes = await loadAsset("/icons/icon-512.png", origin);
  return bytes ? `data:image/png;base64,${Buffer.from(bytes).toString("base64")}` : null;
}

export const loadCardFont = (origin: string) => loadAsset("/fonts/LiberationSans-Bold.ttf", origin);
