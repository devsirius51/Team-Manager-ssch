import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/server/http/errors";
import type {
  ProfileEducation,
  ProfileEducationInput,
} from "@/types/candidate-profiles";

type EducationRow = {
  id: string;
  candidate_profile_id: string;
  sort_order: number;
  degree: string;
  institution: string;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  transcript: string;
};

function mapRow(row: EducationRow): ProfileEducation {
  return {
    id: row.id,
    degree: row.degree,
    institution: row.institution,
    startDate: row.start_date,
    endDate: row.end_date,
    isCurrent: row.is_current,
    transcript: row.transcript,
    sortOrder: row.sort_order,
  };
}

function normalizeInput(
  input: ProfileEducationInput,
  index: number,
): Omit<EducationRow, "id" | "candidate_profile_id"> & { sort_order: number } {
  const degree = input.degree.trim();
  const institution = input.institution.trim();
  const startDate = input.startDate.trim();

  if (!degree || !institution || !startDate) {
    throw new ApiError(
      400,
      `Education row ${index + 1}: degree, institution, and start date are required`,
    );
  }

  const isCurrent = Boolean(input.isCurrent);

  return {
    sort_order: index,
    degree,
    institution,
    start_date: startDate,
    end_date: isCurrent ? null : input.endDate?.trim() || null,
    is_current: isCurrent,
    transcript: input.transcript?.trim() ?? "",
  };
}

export async function listProfileEducation(
  supabase: SupabaseClient,
  profileId: string,
): Promise<ProfileEducation[]> {
  const { data, error } = await supabase
    .from("candidate_profile_education")
    .select("*")
    .eq("candidate_profile_id", profileId)
    .order("sort_order", { ascending: true });

  if (error) throw new ApiError(500, error.message);
  return (data as EducationRow[]).map(mapRow);
}

export async function replaceProfileEducation(
  supabase: SupabaseClient,
  organizationId: string,
  profileId: string,
  inputs: ProfileEducationInput[],
): Promise<ProfileEducation[]> {
  const { error: deleteError } = await supabase
    .from("candidate_profile_education")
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
    .from("candidate_profile_education")
    .insert(rows)
    .select("*");

  if (error) throw new ApiError(500, error.message);
  return (data as EducationRow[])
    .map(mapRow)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

function formatDateRange(edu: ProfileEducation): string {
  const end = edu.isCurrent ? "Present" : edu.endDate?.trim() || "Present";
  return `${edu.startDate} – ${end}`;
}

/** Structured text passed to the resume generator as source of truth for Education. */
export function formatEducationForResumePrompt(
  education: ProfileEducation[],
): string {
  if (education.length === 0) return "";

  const blocks = education.map((edu, index) => {
    const lines = [
      `Entry ${index + 1}:`,
      `- Degree: ${edu.degree}`,
      `- Institution: ${edu.institution}`,
      `- Duration: ${formatDateRange(edu)}`,
    ];

    if (edu.transcript.trim()) {
      lines.push(`- Transcript / details (use on resume as appropriate):`);
      for (const line of edu.transcript.split(/\n+/).filter(Boolean)) {
        lines.push(`  • ${line.trim()}`);
      }
    }

    return lines.join("\n");
  });

  return [
    "STRUCTURED EDUCATION",
    "Generate EDUCATION using resume-format.md:",
    "- Row 1: INSTITUTION (ALL CAPS) left, years right",
    "- Row 2: degree (bold italic)",
    "Use exact degree, institution, and duration from below.",
    "",
    ...blocks,
  ].join("\n");
}
