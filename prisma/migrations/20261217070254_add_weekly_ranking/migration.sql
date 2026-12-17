-- CreateTable
CREATE TABLE "ranking_week" (
    "key" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ranking_week_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "ranking_entry" (
    "weekKey" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "projectId" TEXT,
    "projectName" TEXT NOT NULL,
    "projectSlug" TEXT,
    "tagline" TEXT,
    "score" INTEGER NOT NULL,
    "upvotes" INTEGER NOT NULL,
    "downvotes" INTEGER NOT NULL,

    CONSTRAINT "ranking_entry_pkey" PRIMARY KEY ("weekKey","rank")
);

-- CreateTable
CREATE TABLE "project_badge" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "badgeKey" TEXT NOT NULL,
    "period" TEXT NOT NULL DEFAULT '',
    "rank" INTEGER,
    "awardedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_badge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ranking_entry_projectId_idx" ON "ranking_entry"("projectId");

-- CreateIndex
CREATE INDEX "project_badge_projectId_idx" ON "project_badge"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "project_badge_projectId_badgeKey_period_key" ON "project_badge"("projectId", "badgeKey", "period");

-- CreateIndex
CREATE UNIQUE INDEX "project_badge_badgeKey_period_rank_key" ON "project_badge"("badgeKey", "period", "rank");

-- AddForeignKey
ALTER TABLE "ranking_entry" ADD CONSTRAINT "ranking_entry_weekKey_fkey" FOREIGN KEY ("weekKey") REFERENCES "ranking_week"("key") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ranking_entry" ADD CONSTRAINT "ranking_entry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_badge" ADD CONSTRAINT "project_badge_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
