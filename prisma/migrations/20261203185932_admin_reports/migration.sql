-- AlterTable
ALTER TABLE "Download" ADD COLUMN     "region" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "lastLoginAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Worksheet" ADD COLUMN     "viewCount" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "Download_createdAt_idx" ON "Download"("createdAt");

-- CreateIndex
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");


-- Backfill: older downloads get the user's current profile region (best guess).
UPDATE "Download" d SET "region" = u."region"
FROM "User" u
WHERE d."userId" = u."id" AND d."region" IS NULL AND u."region" IN ('uk', 'us', 'eu', 'in');
