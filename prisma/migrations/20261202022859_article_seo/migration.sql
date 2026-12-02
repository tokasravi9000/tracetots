-- AlterTable
ALTER TABLE "Article" ADD COLUMN     "focusKeywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "seoDescription" TEXT,
ADD COLUMN     "seoTitle" TEXT;

