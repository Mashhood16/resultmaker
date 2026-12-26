-- Add structured fields to LessonPlan
ALTER TABLE "LessonPlan"
  ADD COLUMN IF NOT EXISTS "status" VARCHAR(20) NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS "visibility" VARCHAR(20) NOT NULL DEFAULT 'private',
  ADD COLUMN IF NOT EXISTS "durationMinutes" INTEGER,
  ADD COLUMN IF NOT EXISTS "teacherId" TEXT,
  ADD COLUMN IF NOT EXISTS "data" TEXT;

CREATE INDEX IF NOT EXISTS "LessonPlan_schoolId_status_idx" ON "LessonPlan"("schoolId", "status");