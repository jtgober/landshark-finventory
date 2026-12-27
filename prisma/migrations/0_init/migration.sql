-- CreateEnum
CREATE TYPE "YearlyBadgeType" AS ENUM ('RIDE', 'RUN', 'SWIM', 'COMPLETE');

-- CreateEnum
CREATE TYPE "BadgeTier" AS ENUM ('BRONZE', 'SILVER', 'GOLD');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "stravaAthleteId" BIGINT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "profileImageUrl" TEXT,
    "city" TEXT,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT NOT NULL,
    "tokenExpiresAt" TIMESTAMP(3) NOT NULL,
    "scope" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isAdmin" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Activity" (
    "id" TEXT NOT NULL,
    "stravaActivityId" BIGINT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sportType" TEXT NOT NULL,
    "distanceMeters" DOUBLE PRECISION NOT NULL,
    "movingTimeSeconds" INTEGER NOT NULL,
    "elapsedTimeSeconds" INTEGER NOT NULL,
    "totalElevationGain" DOUBLE PRECISION NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "startDateLocal" TIMESTAMP(3) NOT NULL,
    "timezone" TEXT,
    "averageSpeed" DOUBLE PRECISION,
    "maxSpeed" DOUBLE PRECISION,
    "achievementCount" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Race" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "location" TEXT,
    "raceUrl" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Race_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RaceSignup" (
    "id" TEXT NOT NULL,
    "raceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RaceSignup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kudos" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "giverId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Kudos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserAchievement" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "awardedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserAchievement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserYearlyBadge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "badge" "YearlyBadgeType" NOT NULL,
    "tier" "BadgeTier" NOT NULL,
    "bronzeAt" TIMESTAMP(3) NOT NULL,
    "silverAt" TIMESTAMP(3),
    "goldAt" TIMESTAMP(3),

    CONSTRAINT "UserYearlyBadge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AthleteYearSummary" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "runMeters" DOUBLE PRECISION NOT NULL,
    "rideMeters" DOUBLE PRECISION NOT NULL,
    "swimMeters" DOUBLE PRECISION NOT NULL,
    "totalMeters" DOUBLE PRECISION NOT NULL,
    "activityCount" INTEGER NOT NULL,
    "movingSeconds" INTEGER NOT NULL,
    "elevationMeters" DOUBLE PRECISION NOT NULL,
    "longestActivityMeters" DOUBLE PRECISION NOT NULL,
    "bestDayStreak" INTEGER NOT NULL,
    "bestWeekStreak" INTEGER NOT NULL,
    "kudosReceived" INTEGER NOT NULL,
    "kudosGiven" INTEGER NOT NULL,
    "racesEntered" INTEGER NOT NULL,
    "achievementsEarned" INTEGER NOT NULL,
    "monthlyMeters" JSONB NOT NULL,
    "finalizedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AthleteYearSummary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamTrophyAward" (
    "id" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "key" TEXT NOT NULL,
    "tier" "BadgeTier" NOT NULL,
    "bronzeAt" TIMESTAMP(3) NOT NULL,
    "silverAt" TIMESTAMP(3),
    "goldAt" TIMESTAMP(3),

    CONSTRAINT "TeamTrophyAward_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_stravaAthleteId_key" ON "User"("stravaAthleteId");

-- CreateIndex
CREATE UNIQUE INDEX "Activity_stravaActivityId_key" ON "Activity"("stravaActivityId");

-- CreateIndex
CREATE INDEX "Activity_startDate_idx" ON "Activity"("startDate");

-- CreateIndex
CREATE INDEX "Activity_userId_idx" ON "Activity"("userId");

-- CreateIndex
CREATE INDEX "Race_date_idx" ON "Race"("date");

-- CreateIndex
CREATE UNIQUE INDEX "RaceSignup_raceId_userId_key" ON "RaceSignup"("raceId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Kudos_activityId_giverId_key" ON "Kudos"("activityId", "giverId");

-- CreateIndex
CREATE UNIQUE INDEX "UserAchievement_userId_key_key" ON "UserAchievement"("userId", "key");

-- CreateIndex
CREATE INDEX "UserYearlyBadge_year_idx" ON "UserYearlyBadge"("year");

-- CreateIndex
CREATE UNIQUE INDEX "UserYearlyBadge_userId_year_badge_key" ON "UserYearlyBadge"("userId", "year", "badge");

-- CreateIndex
CREATE INDEX "AthleteYearSummary_year_idx" ON "AthleteYearSummary"("year");

-- CreateIndex
CREATE UNIQUE INDEX "AthleteYearSummary_userId_year_key" ON "AthleteYearSummary"("userId", "year");

-- CreateIndex
CREATE INDEX "TeamTrophyAward_year_idx" ON "TeamTrophyAward"("year");

-- CreateIndex
CREATE UNIQUE INDEX "TeamTrophyAward_year_key_key" ON "TeamTrophyAward"("year", "key");

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Race" ADD CONSTRAINT "Race_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RaceSignup" ADD CONSTRAINT "RaceSignup_raceId_fkey" FOREIGN KEY ("raceId") REFERENCES "Race"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RaceSignup" ADD CONSTRAINT "RaceSignup_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Kudos" ADD CONSTRAINT "Kudos_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "Activity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Kudos" ADD CONSTRAINT "Kudos_giverId_fkey" FOREIGN KEY ("giverId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserAchievement" ADD CONSTRAINT "UserAchievement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserYearlyBadge" ADD CONSTRAINT "UserYearlyBadge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AthleteYearSummary" ADD CONSTRAINT "AthleteYearSummary_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

