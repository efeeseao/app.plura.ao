-- CreateTable
CREATE TABLE "report" (
    "id" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "report_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_revision" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "changes" JSONB NOT NULL,
    "note" TEXT,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_revision_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "report_targetType_targetId_resolvedAt_idx" ON "report"("targetType", "targetId", "resolvedAt");

-- CreateIndex
CREATE INDEX "report_reporterId_idx" ON "report"("reporterId");

-- CreateIndex
CREATE UNIQUE INDEX "report_targetType_targetId_reporterId_key" ON "report"("targetType", "targetId", "reporterId");

-- CreateIndex
CREATE UNIQUE INDEX "project_revision_projectId_key" ON "project_revision"("projectId");

-- CreateIndex
CREATE INDEX "project_revision_status_sentAt_idx" ON "project_revision"("status", "sentAt");

-- AddForeignKey
ALTER TABLE "project_revision" ADD CONSTRAINT "project_revision_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
