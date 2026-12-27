#!/usr/bin/env node
// Runs before `next build` (see the "build" script in package.json). On a Vercel production deploy it
// applies any database migrations in prisma/migrations that production hasn't had yet, so new columns
// exist before the code that reads them goes live. If anything fails, the build fails and the site
// stays on the previous version.
//
// Everywhere else (Preview deploys, local builds) it does nothing, so a branch preview can never change
// the production database. Locally, use `npm run prisma:migrate` instead.
//
// Migrations need a direct (unpooled) connection; see scripts/migrationUrl.mjs for how it's chosen.
//
// Baseline: production was created before migrations were committed, so it has the tables of 0_init but no
// successful record of 0_init. (It does have Prisma's history table from an earlier setup, and the first try
// left a failed 0_init row in it.) Before deploying, this script looks at the database itself: if the club's
// tables exist but 0_init isn't recorded as applied, it checks the database matches 0_init exactly and, only
// if it does, records 0_init as applied (no tables are touched), then applies the later migrations as usual.
// If the database differs from 0_init, it stops and prints the difference.
import { spawnSync } from "node:child_process";
import prismaClient from "@prisma/client";
import { migrationUrl } from "./migrationUrl.mjs";

const BASELINE = "0_init";
// The schema as of 0_init. Later migrations change schema.prisma, so the check compares with this snapshot.
const BASELINE_SCHEMA = "prisma/baseline/0_init.prisma";

if (process.env.VERCEL_ENV !== "production") {
  console.log(`[migrate] Skipping database migrations (VERCEL_ENV=${process.env.VERCEL_ENV ?? "unset"}).`);
  process.exit(0);
}

const env = { ...process.env };
const target = migrationUrl(process.env);
env.DATABASE_URL = target.url;
console.log(`[migrate] Connecting with ${target.source}.`);

function prisma(args) {
  const result = spawnSync("npx", ["prisma", ...args], { env, stdio: "inherit" });
  return result.status ?? 1;
}

// Prisma Migrate's advisory lock key (pg_advisory_lock(72707369)). A migration run through a transaction-mode
// pooler can take this lock on one server connection and send the unlock down another, leaving the lock held
// by an idle pooled connection forever; every later run then times out (P1002). Before migrating, an idle
// holder that has done nothing for a while is disconnected, which releases the lock. A holder that is busy
// (a migration actually running) is left alone.
const MIGRATE_LOCK_KEY = 72707369;
const STALE_AFTER_SECONDS = Number(process.env.MIGRATE_STALE_LOCK_SECONDS ?? 120);

async function releaseStaleMigrationLock() {
  const db = new prismaClient.PrismaClient({ datasources: { db: { url: env.DATABASE_URL } } });
  try {
    const holders = await db.$queryRawUnsafe(
      `SELECT l.pid, a.state, a.application_name,
              (a.state = 'idle' AND a.state_change < now() - make_interval(secs => $2)) AS stale,
              round(extract(epoch FROM now() - a.state_change))::int AS idle_seconds
         FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid
        WHERE l.locktype = 'advisory' AND l.granted AND l.classid = 0 AND l.objid = $1 AND l.objsubid = 1
          AND l.pid <> pg_backend_pid()`,
      MIGRATE_LOCK_KEY,
      STALE_AFTER_SECONDS,
    );
    for (const h of holders) {
      const who = `connection ${h.pid} (${h.state}, ${h.idle_seconds}s since last change, app "${h.application_name}")`;
      if (!h.stale) {
        console.log(`[migrate] The migration lock is held by busy ${who}; leaving it alone.`);
        continue;
      }
      const [{ ok }] = await db.$queryRawUnsafe(`SELECT pg_terminate_backend($1::int) AS ok`, h.pid);
      console.log(`[migrate] Released a stale migration lock held by idle ${who}: ${ok ? "disconnected" : "could not disconnect"}.`);
    }
  } finally {
    await db.$disconnect();
  }
}

/** Whether the club's tables exist, and whether 0_init is recorded as successfully applied. */
async function databaseState() {
  const db = new prismaClient.PrismaClient({ datasources: { db: { url: env.DATABASE_URL } } });
  try {
    const [{ tables, history }] = await db.$queryRawUnsafe(
      `SELECT to_regclass('"User"') IS NOT NULL AS tables, to_regclass('"_prisma_migrations"') IS NOT NULL AS history`,
    );
    if (!history) return { tables, baselined: false };
    const rows = await db.$queryRawUnsafe(
      `SELECT 1 FROM "_prisma_migrations" WHERE migration_name = $1 AND finished_at IS NOT NULL AND rolled_back_at IS NULL`,
      BASELINE,
    );
    return { tables, baselined: rows.length > 0 };
  } finally {
    await db.$disconnect();
  }
}

await releaseStaleMigrationLock();
const { tables, baselined } = await databaseState();
if (tables && !baselined) {
  console.log(`[migrate] Production has tables but ${BASELINE} isn't recorded as applied. Checking it matches...`);
  // --exit-code: 0 = identical, 2 = differences (printed as SQL), anything else = error.
  const diff = prisma([
    "migrate",
    "diff",
    "--from-url",
    env.DATABASE_URL,
    "--to-schema-datamodel",
    BASELINE_SCHEMA,
    "--exit-code",
    "--script",
  ]);
  if (diff !== 0) {
    console.error(
      `[migrate] Production does not match ${BASELINE}${diff === 2 ? " (differences above)" : ""}. ` +
        "Not baselining; the site stays on the previous version. See 'Database migrations' in the README.",
    );
    process.exit(1);
  }

  console.log(`[migrate] Production matches. Recording ${BASELINE} as applied (no tables change)...`);
  if (prisma(["migrate", "resolve", "--applied", BASELINE]) !== 0) process.exit(1);
}

console.log("[migrate] Applying pending database migrations to production...");
process.exit(prisma(["migrate", "deploy"]));
