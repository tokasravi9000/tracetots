-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "billingCountry" TEXT,
ADD COLUMN     "countryMismatch" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Subscription" ADD COLUMN     "priceAmount" INTEGER,
ADD COLUMN     "priceCurrency" TEXT;

-- CreateTable
CREATE TABLE "RegionPrice" (
    "item" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "providerRef" TEXT,
    "providerRefAmount" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RegionPrice_pkey" PRIMARY KEY ("item","region")
);

