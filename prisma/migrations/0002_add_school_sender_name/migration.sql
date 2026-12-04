-- AlterTable (idempotent)
ALTER TABLE "School" ADD COLUMN IF NOT EXISTS "senderName" TEXT;

-- Backfill primary school senderName so existing WhatsApp footer remains intact
UPDATE "School"
SET "senderName" = 'Muhammad Mashhood Tariq'
WHERE "id" = 'cmt953c1f00006unixwwe61c8' AND "senderName" IS NULL;
