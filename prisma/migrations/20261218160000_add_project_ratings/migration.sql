BEGIN;

CREATE TABLE "project_rating" (
    "projectId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stars" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "project_rating_pkey" PRIMARY KEY ("projectId", "userId"),
    CONSTRAINT "project_rating_stars_check" CHECK ("stars" BETWEEN 1 AND 5),
    CONSTRAINT "project_rating_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "project_rating_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "project_rating_userId_idx" ON "project_rating"("userId");

COMMIT;
