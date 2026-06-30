import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/server/http/errors";
import { formatTechEraSection } from "@/server/resumes/tech-era";
import type {
  ProfileWorkExperience,
  ProfileWorkExperienceInput,
} from "@/types/candidate-profiles";
import { WorkMode } from "@/types";

type ExperienceRow = {
  id: string;
  candidate_profile_id: string;
  sort_order: number;
  job_title: string;
  company: string;
  location: string | null;
  work_mode: string | null;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  bullet_count: number;
  bullet_hints: string;
};

const VALID_WORK_MODES = new Set<string>([
  WorkMode.REMOTE,
  WorkMode.ONSITE,
  WorkMode.HYBRID,
]);

function mapRow(row: ExperienceRow): ProfileWorkExperience {
  return {
    id: row.id,
    jobTitle: row.job_title,
    company: row.company,
    location: row.location,
    workMode:
      row.work_mode && VALID_WORK_MODES.has(row.work_mode)
        ? (row.work_mode as WorkMode)
        : null,
    startDate: row.start_date,
    endDate: row.end_date,
    isCurrent: row.is_current,
    bulletCount: row.bullet_count,
    bulletHints: row.bullet_hints,
    sortOrder: row.sort_order,
  };
}

function normalizeInput(
  input: ProfileWorkExperienceInput,
  index: number,
): Omit<ExperienceRow, "id" | "candidate_profile_id"> & {
  sort_order: number;
} {
  const jobTitle = input.jobTitle.trim();
  const company = input.company.trim();
  const startDate = input.startDate.trim();

  if (!jobTitle || !company || !startDate) {
    throw new ApiError(
      400,
      `Work experience row ${index + 1}: job title, company, and start date are required`,
    );
  }

  const bulletCount = Math.min(8, Math.max(1, input.bulletCount ?? 4));
  const workMode = input.workMode?.trim();
  const isCurrent = Boolean(input.isCurrent);

  return {
    sort_order: index,
    job_title: jobTitle,
    company,
    location: input.location?.trim() || null,
    work_mode:
      workMode && VALID_WORK_MODES.has(workMode) ? workMode : null,
    start_date: startDate,
    end_date: isCurrent ? null : input.endDate?.trim() || null,
    is_current: isCurrent,
    bullet_count: bulletCount,
    bullet_hints: input.bulletHints?.trim() ?? "",
  };
}

export async function listProfileExperiences(
  supabase: SupabaseClient,
  profileId: string,
): Promise<ProfileWorkExperience[]> {
  const { data, error } = await supabase
    .from("candidate_profile_experiences")
    .select("*")
    .eq("candidate_profile_id", profileId)
    .order("sort_order", { ascending: true });

  if (error) throw new ApiError(500, error.message);
  return (data as ExperienceRow[]).map(mapRow);
}

export async function replaceProfileExperiences(
  supabase: SupabaseClient,
  organizationId: string,
  profileId: string,
  inputs: ProfileWorkExperienceInput[],
): Promise<ProfileWorkExperience[]> {
  const { error: deleteError } = await supabase
    .from("candidate_profile_experiences")
    .delete()
    .eq("candidate_profile_id", profileId);

  if (deleteError) throw new ApiError(500, deleteError.message);

  if (inputs.length === 0) return [];

  const rows = inputs.map((input, index) => ({
    organization_id: organizationId,
    candidate_profile_id: profileId,
    ...normalizeInput(input, index),
  }));

  const { data, error } = await supabase
    .from("candidate_profile_experiences")
    .insert(rows)
    .select("*");

  if (error) throw new ApiError(500, error.message);
  return (data as ExperienceRow[]).map(mapRow).sort((a, b) => a.sortOrder - b.sortOrder);
}

function formatDateRange(exp: ProfileWorkExperience): string {
  const end = exp.isCurrent ? "Present" : exp.endDate?.trim() || "Present";
  return `${exp.startDate} – ${end}`;
}

/** Structured text passed to the resume generator as source of truth for Experience. */
export function formatExperiencesForResumePrompt(
  experiences: ProfileWorkExperience[],
  options?: { synthesizedRoleIds?: Set<string>; includeTechEra?: boolean },
): string {
  if (experiences.length === 0) return "";

  const synthesizedRoleIds = options?.synthesizedRoleIds ?? new Set<string>();
  const includeTechEra = options?.includeTechEra ?? true;

  const blocks = experiences.map((exp, index) => {
    const lines = [
      `Role ${index + 1}:`,
      `- Job title: ${exp.jobTitle}`,
      `- Company: ${exp.company}`,
    ];

    if (exp.location) lines.push(`- Location: ${exp.location}`);
    lines.push(`- Dates: ${formatDateRange(exp)}`);
    lines.push(`- Bullets to generate: ${exp.bulletCount}`);
    if (exp.bulletHints.trim()) {
      const isSynthesized = synthesizedRoleIds.has(exp.id);
      lines.push(
        isSynthesized
          ? `- Tailored project scenarios for this application (company domain + job context — build bullets from these, preserve metrics):`
          : `- Real projects / accomplishments (manual facts — preserve any numbers exactly):`,
      );
      for (const hint of exp.bulletHints.split(/\n+/).filter(Boolean)) {
        lines.push(`  • ${hint.trim()}`);
      }
    } else {
      lines.push(
        `- Bullet content: Auto-generate from target job + company domain at generation time.`,
      );
    }

    return lines.join("\n");
  });

  return [
    "STRUCTURED WORK EXPERIENCE",
    "Generate EXPERIENCE using the resume-format.md layout:",
    "- Row 1: COMPANY (ALL CAPS) left, location right (city/state only — no Remote/Hybrid/On-site)",
    "- Row 2: job title (bold italic) left, dates right",
    "- Then bullet list from project scenarios",
    "Use exact job title, company, location, and dates from below.",
    "Each role's bullets must match its tailored job title and the target role family.",
    "Write exactly the requested number of scenario-style accomplishment bullets per role.",
    "",
    ...blocks,
    ...(includeTechEra ? ["", formatTechEraSection(experiences)] : []),
  ].join("\n");
}
