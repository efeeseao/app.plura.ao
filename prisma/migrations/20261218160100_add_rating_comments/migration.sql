BEGIN;

ALTER TABLE "project_rating" ADD COLUMN "comment" TEXT;

COMMIT;
