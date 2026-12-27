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
// Baseline: production was created with `prisma db push`, before migrations were committed. The first
// time this runs there, `migrate deploy` refuses (P3005, "database schema is not empty"). The script then
// checks that the database matches 0_init exactly and, only if it does, records 0_init as already applied
// (no tables are touched) and tries again. If the database differs, it stops and prints the difference.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";

const BASELINE = "0_init";

if (process.env.VERCEL_ENV !== "production") {
  console.log(`[migrate] Skipping database migrations (VERCEL_ENV=${process.env.VERCEL_ENV ?? "unset"}).`);
  process.exit(0);
}

const env = { ...process.env };
if (process.env.DIRECT_URL) env.DATABASE_URL = process.env.DIRECT_URL;

function prisma(args, { capture = false } = {}) {
  const result = spawnSync("npx", ["prisma", ...args], {
    env,
    encoding: "utf8",
    stdio: capture ? ["inherit", "pipe", "pipe"] : "inherit",
  });
  if (capture) {
    process.stdout.write(result.stdout ?? "");
    process.stderr.write(result.stderr ?? "");
  }
  return { status: result.status ?? 1, output: `${result.stdout ?? ""}${result.stderr ?? ""}` };
}

console.log("[migrate] Applying pending database migrations to production...");
const first = prisma(["migrate", "deploy"], { capture: true });
if (first.status === 0) process.exit(0);
if (!first.output.includes("P3005")) process.exit(first.status);

// The check below compares production with schema.prisma, which equals 0_init only while 0_init is the
// sole migration. Once others exist, baselining must have happened already (or be done by hand).
const migrations = readdirSync("prisma/migrations", { withFileTypes: true }).filter((d) => d.isDirectory());
if (migrations.length !== 1 || migrations[0].name !== BASELINE) {
  console.error(
    `[migrate] Production has no migration history, and automatic baselining only runs while ${BASELINE} is the ` +
      "only migration. Baseline by hand (see 'Database migrations' in the README).",
  );
  process.exit(1);
}

console.log(`[migrate] Production has tables but no migration history. Checking it matches ${BASELINE}...`);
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
// --exit-code: 0 = identical, 2 = differences (printed above as SQL), anything else = error.
if (diff.status !== 0) {
  console.error(
    `[migrate] Production does not match ${BASELINE}${diff.status === 2 ? " (differences above)" : ""}. ` +
      "Not baselining; the site stays on the previous version. See 'Database migrations' in the README.",
  );
  process.exit(1);
}

console.log(`[migrate] Production matches. Recording ${BASELINE} as already applied (no tables change)...`);
if (prisma(["migrate", "resolve", "--applied", BASELINE]).status !== 0) process.exit(1);
process.exit(prisma(["migrate", "deploy"]).status);
