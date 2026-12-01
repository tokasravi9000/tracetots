-- CreateEnum
CREATE TYPE "WorksheetStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'REJECTED');

-- CreateEnum
CREATE TYPE "WorksheetSource" AS ENUM ('MANUAL', 'TEMPLATE', 'AI');

-- AlterEnum
ALTER TYPE "AuthTokenType" ADD VALUE 'CHANGE_EMAIL';

-- DropIndex
DROP INDEX "Worksheet_published_categoryId_idx";

-- DropIndex
DROP INDEX "Worksheet_published_downloadCount_idx";

-- DropIndex
DROP INDEX "Worksheet_published_subjectId_idx";

-- AlterTable
ALTER TABLE "AuthToken" ADD COLUMN     "data" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "childGradeId" TEXT;

-- AlterTable
ALTER TABLE "Worksheet" ADD COLUMN     "generationHash" TEXT,
ADD COLUMN     "generationParams" JSONB,
ADD COLUMN     "source" "WorksheetSource" NOT NULL DEFAULT 'MANUAL',
ADD COLUMN     "status" "WorksheetStatus" NOT NULL DEFAULT 'DRAFT';

-- Keep existing data: published sheets become PUBLISHED, others DRAFT.
UPDATE "Worksheet" SET "status" = CASE WHEN "published" THEN 'PUBLISHED'::"WorksheetStatus" ELSE 'DRAFT'::"WorksheetStatus" END;
ALTER TABLE "Worksheet" DROP COLUMN "published";

-- CreateIndex
CREATE UNIQUE INDEX "Worksheet_generationHash_key" ON "Worksheet"("generationHash");

-- CreateIndex
CREATE INDEX "Worksheet_status_categoryId_idx" ON "Worksheet"("status", "categoryId");

-- CreateIndex
CREATE INDEX "Worksheet_status_publishedAt_idx" ON "Worksheet"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "Worksheet_status_downloadCount_idx" ON "Worksheet"("status", "downloadCount");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_childGradeId_fkey" FOREIGN KEY ("childGradeId") REFERENCES "Grade"("id") ON DELETE SET NULL ON UPDATE CASCADE;

