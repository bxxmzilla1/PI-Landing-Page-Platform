-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('qualified', 'disqualified');

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "LeadStatus" NOT NULL,
    "disqualifyReason" TEXT,
    "answers" JSONB NOT NULL,
    "accidentWhen" TEXT,
    "accidentType" TEXT,
    "injured" TEXT,
    "treatment" TEXT,
    "fault" TEXT,
    "lawyerStatus" TEXT,
    "state" TEXT,
    "fullName" TEXT,
    "phone" TEXT,
    "consentText" TEXT,
    "consentVersion" TEXT,
    "consentAt" TIMESTAMP(3),
    "ip" TEXT,
    "userAgent" TEXT,
    "pageUrl" TEXT,
    "utm" JSONB,
    "fbclid" TEXT,
    "fbp" TEXT,
    "fbc" TEXT,
    "deliveredAt" TIMESTAMP(3),
    "deliveryAttempts" INTEGER NOT NULL DEFAULT 0,
    "lastDeliveryError" TEXT,
    "ackedAt" TIMESTAMP(3),

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApiKey" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "prefix" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "ApiKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "brandName" TEXT NOT NULL DEFAULT 'Your Brand',
    "themeId" TEXT NOT NULL DEFAULT 'blue',
    "callbackPhone" TEXT,
    "webhookUrl" TEXT,
    "webhookSecret" TEXT,
    "metaPixelId" TEXT,
    "metaCapiToken" TEXT,
    "metaTestEventCode" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlockedVisitor" (
    "id" TEXT NOT NULL,
    "ip" TEXT,
    "phone" TEXT,
    "cookieId" TEXT,
    "reason" TEXT NOT NULL,
    "leadId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BlockedVisitor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "Lead_createdAt_idx" ON "Lead"("createdAt");

-- CreateIndex
CREATE INDEX "Lead_status_createdAt_idx" ON "Lead"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Lead_phone_createdAt_idx" ON "Lead"("phone", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ApiKey_keyHash_key" ON "ApiKey"("keyHash");

-- CreateIndex
CREATE INDEX "ApiKey_prefix_idx" ON "ApiKey"("prefix");

-- CreateIndex
CREATE INDEX "BlockedVisitor_ip_idx" ON "BlockedVisitor"("ip");

-- CreateIndex
CREATE INDEX "BlockedVisitor_phone_idx" ON "BlockedVisitor"("phone");

-- CreateIndex
CREATE INDEX "BlockedVisitor_cookieId_idx" ON "BlockedVisitor"("cookieId");
