-- AlterTable
ALTER TABLE "Settings" ADD COLUMN "openaiPixelId" TEXT,
ADD COLUMN "openaiPixelDebug" BOOLEAN NOT NULL DEFAULT false;
