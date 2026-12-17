-- CreateTable
CREATE TABLE "project_visit" (
    "projectId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "visitor" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_visit_pkey" PRIMARY KEY ("projectId","day","visitor")
);

-- CreateTable
CREATE TABLE "project_click" (
    "projectId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "visitor" TEXT NOT NULL,
    "link" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_click_pkey" PRIMARY KEY ("projectId","day","visitor","link")
);

-- CreateTable
CREATE TABLE "metric_salt" (
    "day" TEXT NOT NULL,
    "salt" TEXT NOT NULL,

    CONSTRAINT "metric_salt_pkey" PRIMARY KEY ("day")
);

-- CreateIndex
CREATE INDEX "project_visit_day_idx" ON "project_visit"("day");

-- CreateIndex
CREATE INDEX "project_click_day_idx" ON "project_click"("day");

-- AddForeignKey
ALTER TABLE "project_visit" ADD CONSTRAINT "project_visit_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_click" ADD CONSTRAINT "project_click_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
