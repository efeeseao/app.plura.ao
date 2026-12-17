-- AlterTable
ALTER TABLE "project" ADD COLUMN     "availableSince" TEXT;

-- AlterTable
ALTER TABLE "ranking_entry" ADD COLUMN     "announcementKind" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "announcementTitle" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "announcement" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'in-review',
    "reviewNote" TEXT,
    "weekKey" TEXT,
    "supportCount" INTEGER NOT NULL DEFAULT 0,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "announcement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "announcement_support" (
    "announcementId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "valid" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "announcement_support_pkey" PRIMARY KEY ("announcementId","userId")
);

-- CreateIndex
CREATE INDEX "announcement_status_weekKey_idx" ON "announcement"("status", "weekKey");

-- CreateIndex
CREATE INDEX "announcement_status_publishedAt_idx" ON "announcement"("status", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "announcement_projectId_weekKey_key" ON "announcement"("projectId", "weekKey");

-- CreateIndex
CREATE INDEX "announcement_support_userId_idx" ON "announcement_support"("userId");

-- AddForeignKey
ALTER TABLE "announcement" ADD CONSTRAINT "announcement_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcement_support" ADD CONSTRAINT "announcement_support_announcementId_fkey" FOREIGN KEY ("announcementId") REFERENCES "announcement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcement_support" ADD CONSTRAINT "announcement_support_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
