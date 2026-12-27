import { describe, expect, it } from "vitest";
// @ts-expect-error: a plain .mjs build script without type declarations
import { migrationUrl } from "../../../scripts/migrationUrl.mjs";

const pooled = "postgresql://user:secret@ep-green-voice-b5jv9ieu-pooler.c-7.us-east-2.aws.neon.tech/neondb?sslmode=require";

describe("migrationUrl", () => {
  it("prefers DIRECT_URL", () => {
    expect(migrationUrl({ DATABASE_URL: pooled, DIRECT_URL: "postgresql://direct/db" }).url).toBe("postgresql://direct/db");
  });

  it("drops -pooler from a Neon address, keeping everything else", () => {
    expect(migrationUrl({ DATABASE_URL: pooled }).url).toBe(
      "postgresql://user:secret@ep-green-voice-b5jv9ieu.c-7.us-east-2.aws.neon.tech/neondb?sslmode=require",
    );
  });

  it("leaves other addresses alone", () => {
    const other = "postgresql://u:p@db.example.com:5432/app";
    expect(migrationUrl({ DATABASE_URL: other }).url).toBe(other);
    expect(migrationUrl({ DATABASE_URL: "postgresql://u:p@x-pooler.example.com/db" }).url).toBe(
      "postgresql://u:p@x-pooler.example.com/db",
    );
  });
});
