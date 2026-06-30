import { callDeepSeek } from "@/server/resumes/deepseek";
import { storeResumeDownload } from "@/server/resumes/download-cache";
import { htmlToPdfBuffer } from "@/server/resumes/pdf";
import {
  buildResumeUserContent,
  RESUME_SYSTEM_PROMPT,
} from "@/server/resumes/prompts";
import {
  buildTailoringPlan,
  formatTailoringPlanForPrompt,
} from "@/server/resumes/overlap";
import { analyzeJobDescription } from "@/server/resumes/job-analysis";
import { tailorExperienceJobTitles } from "@/server/resumes/role-title-tailoring";
import { enrichExperiencesWithScenarios } from "@/server/resumes/scenario-synthesis";
import { humanizeResumeBodyHtml } from "@/server/resumes/humanize";
import { ensureResumeQuality } from "@/server/resumes/resume-quality";
import {
  buildResumeHeaderHtml,
  normalizeResumeHtml,
} from "@/server/resumes/format";
import {
  buildStructuralResumePrompt,
  type ResumeGenerationProfile,
} from "@/server/resumes/load-profile";
import { buildResumeProfileFilename } from "@/lib/resumes/download-filename";
import { pickResumeTheme } from "@/lib/resumes/resume-themes";
import { buildResumePreviewScopedCss } from "@/server/resumes/preview-css";
import type { GenerateResumeResult } from "@/types/resume-generation";

export interface GenerateTailoredResumeOptions {
  profileId: string;
  jobId?: string | null;
}

export async function generateTailoredResume(
  profile: ResumeGenerationProfile,
  jobDescription: string,
  options: GenerateTailoredResumeOptions,
): Promise<GenerateResumeResult> {
  const trimmedJob = jobDescription.trim();
  if (!trimmedJob) {
    throw new Error("Job description is required");
  }

  const theme = pickResumeTheme(options.profileId, options.jobId);

  const analysis = await analyzeJobDescription(trimmedJob);
  const resolvedCompany =
    analysis.company && analysis.company !== "Unknown" && analysis.company !== "Not specified"
      ? analysis.company
      : "Unknown";
  const resolvedTitle =
    analysis.title && analysis.title !== "Not specified" ? analysis.title : "Role";
  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(" ");

  const titledExperiences = tailorExperienceJobTitles(profile.experiences, analysis);

  const { experiences, synthesizedRoleIds } = await enrichExperiencesWithScenarios(
    titledExperiences,
    analysis,
  );

  const resumePrompt = buildStructuralResumePrompt(
    experiences,
    profile.education,
    { synthesizedRoleIds },
  );

  const tailoringPlan = buildTailoringPlan(analysis);

  const draftBodyHtml = await callDeepSeek(
    {
      model: "deepseek-chat",
      messages: [
        { role: "system", content: RESUME_SYSTEM_PROMPT },
        {
          role: "user",
          content: buildResumeUserContent(fullName, resumePrompt, analysis),
        },
      ],
      max_tokens: 8000,
      temperature: 0.55,
    },
    { timeoutMs: 90_000 },
  );

  const humanizedHtml = await humanizeResumeBodyHtml(
    normalizeResumeHtml(draftBodyHtml),
    analysis,
  );

  const bodyHtml = await ensureResumeQuality(humanizedHtml, experiences, analysis);

  const resumeHtml = normalizeResumeHtml(
    `${buildResumeHeaderHtml(profile)}\n${bodyHtml}`,
  );
  const resumeBuffer = await htmlToPdfBuffer(resumeHtml, theme);
  const profileName = [profile.firstName, profile.lastName].filter(Boolean).join(" ").trim();
  const filename = buildResumeProfileFilename(profileName || "Candidate");
  const downloadId = storeResumeDownload(resumeBuffer, filename);
  const previewCss = buildResumePreviewScopedCss(theme);

  return {
    companyName: resolvedCompany,
    jobTitle: resolvedTitle,
    themeId: theme.id,
    themeLabel: theme.label,
    previewCss,
    filename,
    resumeHtml,
    downloadId,
    pdfBase64: resumeBuffer.toString("base64"),
    tailoringNotes: formatTailoringPlanForPrompt(tailoringPlan),
    rolesWithSynthesizedScenarios: synthesizedRoleIds.size,
  };
}
