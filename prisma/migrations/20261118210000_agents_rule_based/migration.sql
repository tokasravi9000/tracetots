-- AlterTable
ALTER TABLE "AgentRun" DROP COLUMN "costUsd",
DROP COLUMN "inputTokens",
DROP COLUMN "mock",
DROP COLUMN "model",
DROP COLUMN "outputTokens";

-- AlterTable
ALTER TABLE "AgentSetting" DROP COLUMN "dailyBudgetUsd",
ADD COLUMN     "maxRunsPerDay" INTEGER NOT NULL DEFAULT 10;

-- AlterTable
ALTER TABLE "AgentStep" DROP COLUMN "inputTokens",
DROP COLUMN "kind",
DROP COLUMN "outputTokens",
ALTER COLUMN "toolName" SET NOT NULL;

