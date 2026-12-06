-- Add secondaryColor to School for full white-label theming
ALTER TABLE "School"
  ADD COLUMN IF NOT EXISTS "secondaryColor" TEXT;
