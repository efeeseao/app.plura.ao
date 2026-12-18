BEGIN;

ALTER TABLE "project"
    ADD COLUMN "tagLinks" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "detailsCheckedAt" TIMESTAMP(3),
    ADD COLUMN "detailsReminderAt" TIMESTAMP(3);

CREATE INDEX "project_status_detailsReminderAt_detailsCheckedAt_idx"
    ON "project"("status", "detailsReminderAt", "detailsCheckedAt");

CREATE TABLE "site_visit" (
    "day" TEXT NOT NULL,
    "visitor" TEXT NOT NULL,
    "country" TEXT,
    CONSTRAINT "site_visit_pkey" PRIMARY KEY ("day", "visitor")
);

INSERT INTO "site_visit" ("day", "visitor")
SELECT DISTINCT "day", "visitor" FROM "project_visit";

UPDATE "project"
SET "searchText" = ' ' || TRIM(regexp_replace("searchText", '[^[:alnum:]]+', ' ', 'g')) || ' '
WHERE "searchText" <> '';

COMMIT;
