CREATE TABLE IF NOT EXISTS "ClassTest" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "classId" TEXT,
    "subjectId" TEXT,
    "title" TEXT NOT NULL,
    "testDate" TIMESTAMP(3),
    "syllabus" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassTest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ClassTest_schoolId_idx" ON "ClassTest"("schoolId");
CREATE INDEX IF NOT EXISTS "ClassTest_classId_idx" ON "ClassTest"("classId");
CREATE INDEX IF NOT EXISTS "ClassTest_subjectId_idx" ON "ClassTest"("subjectId");

ALTER TABLE "ClassTest" ADD CONSTRAINT "ClassTest_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE SET NULL ON UPDATE CASCADE;
