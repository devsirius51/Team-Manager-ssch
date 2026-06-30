import { JOB_LINK_NOT_SPECIFIED } from "@/lib/jobs/job-link-utils";

export function isJobLinkPlaceholder(value: string | null | undefined): boolean {
  if (!value?.trim()) return true;
  const normalized = value.trim().toLowerCase();
  return (
    normalized === JOB_LINK_NOT_SPECIFIED.toLowerCase() ||
    normalized === "unknown" ||
    normalized === "unknown company" ||
    normalized === "untitled role"
  );
}

export function formatJobLinkCell(value: string): string {
  return value?.trim() || JOB_LINK_NOT_SPECIFIED;
}

/** Prefer AI-extracted values; fall back to stored job fields when they are real (not placeholders). */
export function resolveJobMetadataFields(options: {
  role?: string | null;
  company?: string | null;
  extractedRole?: string | null;
  extractedCompany?: string | null;
}): { role?: string; company?: string } {
  const extractedRole = options.extractedRole?.trim();
  const extractedCompany = options.extractedCompany?.trim();
  const storedRole = options.role?.trim();
  const storedCompany = options.company?.trim();

  return {
    role:
      extractedRole ||
      (!isJobLinkPlaceholder(storedRole) ? storedRole : undefined),
    company:
      extractedCompany ||
      (!isJobLinkPlaceholder(storedCompany) ? storedCompany : undefined),
  };
}
