-- Replace prefix-only indexes with the compound indexes used by cursor pagination.
DROP INDEX "StudentProfile_visibleToCompanies_deletedAt_idx";
DROP INDEX "Job_companyId_createdAt_idx";
DROP INDEX "Application_studentId_createdAt_idx";
DROP INDEX "Application_jobId_createdAt_idx";
DROP INDEX "SavedCandidate_companyId_createdAt_idx";

CREATE INDEX "User_createdAt_id_idx" ON "User"("createdAt", "id");

CREATE INDEX "StudentProfile_visibleToCompanies_deletedAt_createdAt_id_idx"
  ON "StudentProfile"("visibleToCompanies", "deletedAt", "createdAt", "id");
CREATE INDEX "StudentProfile_createdAt_id_idx"
  ON "StudentProfile"("createdAt", "id");

CREATE INDEX "CompanyProfile_approvalStatus_createdAt_id_idx"
  ON "CompanyProfile"("approvalStatus", "createdAt", "id");
CREATE INDEX "CompanyProfile_createdAt_id_idx"
  ON "CompanyProfile"("createdAt", "id");

CREATE INDEX "Job_status_deletedAt_createdAt_id_idx"
  ON "Job"("status", "deletedAt", "createdAt", "id");
CREATE INDEX "Job_status_createdAt_id_idx"
  ON "Job"("status", "createdAt", "id");
CREATE INDEX "Job_companyId_createdAt_id_idx"
  ON "Job"("companyId", "createdAt", "id");
CREATE INDEX "Job_createdAt_id_idx" ON "Job"("createdAt", "id");

CREATE INDEX "Application_studentId_createdAt_id_idx"
  ON "Application"("studentId", "createdAt", "id");
CREATE INDEX "Application_jobId_createdAt_id_idx"
  ON "Application"("jobId", "createdAt", "id");
CREATE INDEX "Application_createdAt_id_idx"
  ON "Application"("createdAt", "id");

CREATE INDEX "SavedCandidate_companyId_createdAt_id_idx"
  ON "SavedCandidate"("companyId", "createdAt", "id");
