-- CreateTable
CREATE TABLE "ContentList" (
    "key" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "reviewed" BOOLEAN NOT NULL DEFAULT false,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentList_pkey" PRIMARY KEY ("key")
);

