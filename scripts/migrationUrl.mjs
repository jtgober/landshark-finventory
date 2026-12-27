// The database address migrations should use. Prisma Migrate holds a Postgres advisory lock for the whole run,
// which a transaction-mode connection pooler can't keep, so it times out (P1002). Migrations therefore use:
//   1. DIRECT_URL, when it's set;
//   2. otherwise, for a Neon pooled address (host "ep-xxx-pooler.region.aws.neon.tech"), the same address without
//      "-pooler", which is Neon's direct connection;
//   3. otherwise DATABASE_URL as it is.
// The site itself keeps using DATABASE_URL (pooled) at runtime.
export function migrationUrl({ DATABASE_URL, DIRECT_URL } = {}) {
  if (DIRECT_URL) return { url: DIRECT_URL, source: "DIRECT_URL" };
  if (!DATABASE_URL) return { url: DATABASE_URL, source: "DATABASE_URL" };
  try {
    const url = new URL(DATABASE_URL);
    const [first, ...rest] = url.hostname.split(".");
    if (first.endsWith("-pooler") && url.hostname.endsWith(".neon.tech")) {
      url.hostname = [first.slice(0, -"-pooler".length), ...rest].join(".");
      return { url: url.toString(), source: "Neon direct connection (DATABASE_URL without -pooler)" };
    }
  } catch {
    // Not a parseable URL: use it as it is and let Prisma report the problem.
  }
  return { url: DATABASE_URL, source: "DATABASE_URL" };
}
