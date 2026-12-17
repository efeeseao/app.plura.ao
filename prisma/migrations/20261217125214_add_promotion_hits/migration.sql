-- CreateTable
CREATE TABLE "promotion_hit" (
    "targetId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "visitor" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "promotion_hit_pkey" PRIMARY KEY ("targetId","kind","day","visitor")
);

-- CreateIndex
CREATE INDEX "promotion_hit_targetId_day_idx" ON "promotion_hit"("targetId", "day");
