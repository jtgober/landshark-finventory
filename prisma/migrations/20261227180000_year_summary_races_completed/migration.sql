-- AlterTable
ALTER TABLE "AthleteYearSummary" ADD COLUMN     "racesCompleted" INTEGER NOT NULL DEFAULT 0;

-- Fill in snapshots frozen before this column existed: the member's signed-up races in that year whose date had
-- passed when the snapshot was frozen (the same count finalizeYear now stores).
UPDATE "AthleteYearSummary" AS s
SET "racesCompleted" = (
  SELECT COUNT(*)
  FROM "RaceSignup" AS rs
  JOIN "Race" AS r ON r."id" = rs."raceId"
  WHERE rs."userId" = s."userId"
    AND r."date" >= make_timestamp(s."year", 1, 1, 0, 0, 0)
    AND r."date" < make_timestamp(s."year" + 1, 1, 1, 0, 0, 0)
    AND r."date" <= s."finalizedAt"
);
