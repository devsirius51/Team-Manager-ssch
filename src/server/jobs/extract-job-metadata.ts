import { analyzeJobDescription } from "@/server/resumes/job-analysis";

const PLACEHOLDER_TITLES = new Set(
  ["not specified", "unknown", "untitled role", "untitled"].map((value) =>
    value.toLowerCase(),
  ),
);

const PLACEHOLDER_COMPANIES = new Set(
  ["unknown", "unknown company", "not specified"].map((value) =>
    value.toLowerCase(),
  ),
);

export interface ExtractedJobMetadata {
  title: string | null;
  company: string | null;
}

function normalizeTitle(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || PLACEHOLDER_TITLES.has(trimmed.toLowerCase())) {
    return null;
  }
  return trimmed;
}

function normalizeCompany(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || PLACEHOLDER_COMPANIES.has(trimmed.toLowerCase())) {
    return null;
  }
  return trimmed;
}

export async function extractJobMetadataFromDescription(
  jobDescription: string,
): Promise<ExtractedJobMetadata> {
  const trimmed = jobDescription.trim();
  if (!trimmed) {
    return { title: null, company: null };
  }

  const analysis = await analyzeJobDescription(trimmed, { fast: true });
  return {
    title: normalizeTitle(analysis.title),
    company: normalizeCompany(analysis.company),
  };
}
