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
CREATE INDEX "TeamTrophyAward_year_idx" ON "TeamTrophyAward"("year");

-- CreateIndex
CREATE UNIQUE INDEX "TeamTrophyAward_year_key_key" ON "TeamTrophyAward"("year", "key");

