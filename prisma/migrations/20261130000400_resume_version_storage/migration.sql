ALTER TABLE "ResumeVersion"
  ADD COLUMN "storageKey" TEXT,
  ADD COLUMN "fileName" TEXT,
  ADD COLUMN "mimeType" TEXT,
  ADD COLUMN "sizeBytes" INTEGER;
