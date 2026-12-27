#!/usr/bin/env node
// Runs before `next build` (see the "build" script in package.json). On a Vercel production deploy it
// applies any database migrations in prisma/migrations that production hasn't had yet, so new columns
// exist before the code that reads them goes live. If a migration fails, the build fails and the
// site stays on the previous version.
//
// Everywhere else (Preview deploys, local builds) it does nothing, so a branch preview can never change
// the production database. Locally, use `npm run prisma:migrate` instead.
//
// If DATABASE_URL goes through a connection pooler, set DIRECT_URL to the direct (unpooled) connection:
// migrations use it when it's present.
import { spawnSync } from "node:child_process";

if (process.env.VERCEL_ENV !== "production") {
  console.log(`[migrate] Skipping database migrations (VERCEL_ENV=${process.env.VERCEL_ENV ?? "unset"}).`);
  process.exit(0);
}

const env = { ...process.env };
if (process.env.DIRECT_URL) env.DATABASE_URL = process.env.DIRECT_URL;

console.log("[migrate] Applying pending database migrations to production...");
const result = spawnSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit", env });
process.exit(result.status ?? 1);
