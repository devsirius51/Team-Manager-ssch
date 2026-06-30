import { callDeepSeek } from "@/server/resumes/deepseek";
import {
  buildJobAnalysisUserContent,
  EMPTY_JOB_ANALYSIS,
  JOB_ANALYSIS_SYSTEM_PROMPT,
  parseJobAnalysis,
  type JobAnalysis,
} from "@/server/resumes/prompts";
import { enrichTouchpointsFromJobText } from "@/server/resumes/jd-touchpoints";
import { enrichMustHaveTechFromJobText } from "@/server/resumes/primary-stack";
import { inferRoleFamily } from "@/server/resumes/role-family";

function inferCompanyFromJobText(jobDescription: string): string | null {
  const trimmed = jobDescription.trim();
  if (!trimmed) return null;

  const aboutMatch = trimmed.match(/^About\s+([^\n]+)/im);
  if (aboutMatch?.[1]?.trim()) {
    return aboutMatch[1].trim();
  }

  for (const line of trimmed.split(/\n/).map((value) => value.trim()).filter(Boolean).slice(0, 20)) {
    const companyMatch = line.match(/^([A-Z][A-Za-z0-9&.'-]{1,60}?)\s+is\s+(?:a|an|the)\s+/);
    if (companyMatch?.[1]?.trim()) {
      return companyMatch[1].trim();
    }
  }

  return null;
}

function enrichAnalysisFromJobText(
  analysis: JobAnalysis,
  jobDescription: string,
): JobAnalysis {
  const enriched = { ...analysis };
  const trimmed = jobDescription.trim();

  if (
    (!enriched.title || enriched.title === "Not specified") &&
    trimmed.length > 0
  ) {
    const firstLine = trimmed.split(/\n/)[0]?.trim();
    if (firstLine && firstLine.length <= 120) {
      enriched.title = firstLine;
    }
  }

  if (
    (!enriched.company ||
      enriched.company === "Unknown" ||
      enriched.company === "Not specified") &&
    trimmed.length > 0
  ) {
    const inferredCompany = inferCompanyFromJobText(trimmed);
    if (inferredCompany) {
      enriched.company = inferredCompany;
    }
  }

  if (enriched.themes.length === 0 && trimmed.length > 0) {
    enriched.themes = [trimmed.slice(0, 500)];
  }

  enriched.roleFamily = inferRoleFamily(enriched);
  enriched.mustHaveTech = enrichMustHaveTechFromJobText(enriched, trimmed);
  return enrichTouchpointsFromJobText(enriched, trimmed);
}

export async function analyzeJobDescription(
  jobDescription: string,
  options?: { fast?: boolean },
): Promise<JobAnalysis> {
  const model = options?.fast ? "deepseek-chat" : "deepseek-reasoner";
  const maxTokens = options?.fast ? 400 : 700;
  const timeoutMs = options?.fast ? 20_000 : 30_000;

  const raw = await callDeepSeek(
    {
      model,
      messages: [
        { role: "system", content: JOB_ANALYSIS_SYSTEM_PROMPT },
        { role: "user", content: buildJobAnalysisUserContent(jobDescription) },
      ],
      max_tokens: maxTokens,
      temperature: 0.25,
    },
    { timeoutMs },
  );

  try {
    return enrichAnalysisFromJobText(parseJobAnalysis(raw), jobDescription);
  } catch {
    return enrichAnalysisFromJobText({ ...EMPTY_JOB_ANALYSIS }, jobDescription);
  }
}
