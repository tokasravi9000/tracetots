-- CreateTable
CREATE TABLE "Drawing" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "theme" TEXT NOT NULL,
    "svg" TEXT NOT NULL,
    "titleEnGB" TEXT NOT NULL,
    "titleEnUS" TEXT NOT NULL,
    "titleHi" TEXT NOT NULL,
    "difficulty" "Difficulty" NOT NULL,
    "ageGroups" TEXT[],
    "shapes" TEXT[],
    "instructions" TEXT[],
    "symmetric" BOOLEAN NOT NULL DEFAULT false,
    "license" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "reviewed" BOOLEAN NOT NULL DEFAULT false,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Drawing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Drawing_slug_key" ON "Drawing"("slug");

-- CreateIndex
CREATE INDEX "Drawing_theme_difficulty_idx" ON "Drawing"("theme", "difficulty");

