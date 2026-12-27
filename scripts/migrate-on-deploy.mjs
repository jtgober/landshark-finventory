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
