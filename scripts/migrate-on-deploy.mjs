#!/usr/bin/env node
// Runs before `next build` (see the "build" script in package.json). On a Vercel production deploy it
// applies any database migrations in prisma/migrations that production hasn't had yet, so new columns
// exist before the code that reads them goes live. If anything fails, the build fails and the site
// stays on the previous version.
//
// Everywhere else (Preview deploys, local builds) it does nothing, so a branch preview can never change
// the production database. Locally, use `npm run prisma:migrate` instead.
//
// If DATABASE_URL goes through a connection pooler, set DIRECT_URL to the direct (unpooled) connection:
// migrations use it when it's present.
//
// Baseline: production was created before migrations were committed, so it has the tables of 0_init but no
// successful record of 0_init. (It does have Prisma's history table from an earlier setup, and the first try
// left a failed 0_init row in it.) Before deploying, this script looks at the database itself: if the club's
// tables exist but 0_init isn't recorded as applied, it checks the database matches 0_init exactly and, only
// if it does, records 0_init as applied (no tables are touched). If the database differs, it stops and
// prints the difference.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import prismaClient from "@prisma/client";

const BASELINE = "0_init";

if (process.env.VERCEL_ENV !== "production") {
  console.log(`[migrate] Skipping database migrations (VERCEL_ENV=${process.env.VERCEL_ENV ?? "unset"}).`);
  process.exit(0);
}

const env = { ...process.env };
if (process.env.DIRECT_URL) env.DATABASE_URL = process.env.DIRECT_URL;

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
  // The check compares production with schema.prisma, which equals 0_init only while 0_init is the only
  // migration. Once others exist, baselining must have happened already (or be done by hand).
  const migrations = readdirSync("prisma/migrations", { withFileTypes: true }).filter((d) => d.isDirectory());
  if (migrations.length !== 1 || migrations[0].name !== BASELINE) {
    console.error(
      `[migrate] Production has tables but ${BASELINE} isn't recorded as applied, and automatic baselining only ` +
        `runs while ${BASELINE} is the only migration. Baseline by hand (see 'Database migrations' in the README).`,
    );
    process.exit(1);
  }

  console.log(`[migrate] Production has tables but ${BASELINE} isn't recorded as applied. Checking it matches...`);
  // --exit-code: 0 = identical, 2 = differences (printed as SQL), anything else = error.
  const diff = prisma([
    "migrate",
    "diff",
    "--from-url",
    env.DATABASE_URL,
    "--to-schema-datamodel",
    "prisma/schema.prisma",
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
