-- AlterTable
ALTER TABLE "project" ADD COLUMN     "hiddenWithOwner" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "project_badge" ADD COLUMN     "celebratedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "project_comment" ADD COLUMN     "hiddenWithAuthor" BOOLEAN NOT NULL DEFAULT false;
