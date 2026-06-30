import type { SupabaseClient } from "@supabase/supabase-js";
import { canApplyForJobs, isManagerLike } from "@/lib/auth/scope";
import { formatEducationForResumePrompt, listProfileEducation } from "@/server/candidate-profiles/education";
import { formatExperiencesForResumePrompt, listProfileExperiences } from "@/server/candidate-profiles/experiences";
import { ApiError } from "@/server/http/errors";
import type { ProfileEducation, ProfileWorkExperience } from "@/types/candidate-profiles";
import { User } from "@/types";

export interface ResumeGenerationProfile {
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  city: string | null;
  state: string | null;
  linkedinUrl: string | null;
  title: string;
  skills: string[];
  summary: string | null;
  managerNotes: string | null;
  resumeSourceText: string | null;
  experiences: ProfileWorkExperience[];
  education: ProfileEducation[];
}

type CandidateRow = {
  id: string;
  display_name: string;
  title: string;
  summary: string | null;
  skills: string[] | null;
  linkedin_url: string | null;
  manager_notes: string | null;
  resume_source_text: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  state: string | null;
};

function splitDisplayName(displayName: string) {
  const parts = displayName.trim().split(/\s+/);
  if (parts.length === 0) return { firstName: "Candidate", lastName: "" };
  if (parts.length === 1) return { firstName: parts[0], lastName: "" };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

export function buildStructuralResumePrompt(
  experiences: ProfileWorkExperience[],
  education: ProfileEducation[],
  options?: { synthesizedRoleIds?: Set<string> },
): string {
  const experienceBlock = formatExperiencesForResumePrompt(experiences, options);
  const educationBlock = formatEducationForResumePrompt(education);

  const parts: string[] = [
    "BENCH PROFILE — IMMUTABLE FACTS ONLY",
    "Use exactly these employers, dates, locations, and education.",
    "Job titles below are tailored to the TARGET JOB with seniority progression (older roles = junior, recent = senior/lead).",
    "Use each role's job title exactly on the resume. Bullets must match that title and the target role family.",
    "Do NOT use any bench profile summary, skills list, or resume source text.",
    "",
  ];

  if (experienceBlock) parts.push(experienceBlock);
  if (educationBlock) parts.push(educationBlock);

  if (!experienceBlock && !educationBlock) {
    throw new ApiError(
      400,
      "This profile has no work experience or education. Add at least one role on the bench profile.",
    );
  }

  return parts.join("\n\n");
}

async function assertBidderAssignment(
  supabase: SupabaseClient,
  bidderId: string,
  profileId: string,
) {
  const { data, error } = await supabase
    .from("profile_bidder_assignments")
    .select("id")
    .eq("bidder_id", bidderId)
    .eq("candidate_profile_id", profileId)
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new ApiError(403, "Profile not assigned to you");
  }
}

export async function loadResumeGenerationProfile(
  supabase: SupabaseClient,
  actor: User,
  profileId: string,
): Promise<ResumeGenerationProfile> {
  const { data: actorRow, error: actorError } = await supabase
    .from("profiles")
    .select("organization_id")
    .eq("id", actor.id)
    .single();

  if (actorError || !actorRow?.organization_id) {
    throw new ApiError(500, "Could not resolve organization");
  }

  const { data, error } = await supabase
    .from("candidate_profiles")
    .select(
      `
      id,
      display_name,
      title,
      summary,
      skills,
      linkedin_url,
      manager_notes,
      resume_source_text,
      email,
      phone,
      city,
      state,
      organization_id
    `,
    )
    .eq("id", profileId)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError(404, "Profile not found");

  const row = data as CandidateRow & { organization_id: string };

  if (row.organization_id !== actorRow.organization_id) {
    throw new ApiError(403, "Forbidden");
  }

  if (isManagerLike(actor.role)) {
    // Managers and admins may generate for any bench profile in their org.
  } else if (canApplyForJobs(actor.role)) {
    await assertBidderAssignment(supabase, actor.id, profileId);
  } else {
    throw new ApiError(403, "Forbidden");
  }

  const { firstName, lastName } = splitDisplayName(row.display_name);
  const [experiences, education] = await Promise.all([
    listProfileExperiences(supabase, profileId),
    listProfileEducation(supabase, profileId),
  ]);

  return {
    firstName,
    lastName,
    email: row.email,
    phone: row.phone,
    city: row.city,
    state: row.state,
    linkedinUrl: row.linkedin_url,
    title: row.title,
    skills: row.skills ?? [],
    summary: row.summary,
    managerNotes: row.manager_notes,
    resumeSourceText: row.resume_source_text,
    experiences,
    education,
  };
}
