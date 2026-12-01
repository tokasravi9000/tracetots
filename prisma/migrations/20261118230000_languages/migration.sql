-- AlterTable
ALTER TABLE "Pack" ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'en',
ADD COLUMN     "script" TEXT NOT NULL DEFAULT 'latin';

-- AlterTable
ALTER TABLE "Section" ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'en',
ADD COLUMN     "nativeName" TEXT;

-- AlterTable
ALTER TABLE "Worksheet" ADD COLUMN     "script" TEXT NOT NULL DEFAULT 'latin',
ADD COLUMN     "subtitle" TEXT;

-- CreateIndex
CREATE INDEX "Worksheet_status_language_publishedAt_idx" ON "Worksheet"("status", "language", "publishedAt");

