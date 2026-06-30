import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/server/http/errors";
import { ProfileStatus } from "@/types";
import type {
  CandidateProfileRecord,
  CreateCandidateProfileInput,
  ProfileProviderOption,
  UpdateCandidateProfileInput,
} from "@/types/candidate-profiles";

const PROFILE_STATUSES = new Set<ProfileStatus>([
  ProfileStatus.ACTIVE,
  ProfileStatus.PAUSED,
  ProfileStatus.ARCHIVED,
]);

type CandidateProfileRow = {
  id: string;
  provider_id: string;
  display_name: string;
  title: string;
  summary: string | null;
  skills: string[];
  status: string;
  portfolio_url: string | null;
  linkedin_url: string | null;
  manager_notes: string | null;
  resume_source_text: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  state: string | null;
  created_at: string;
  updated_at: string;
  profiles:
    | { first_name: string; last_name: string }
    | { first_name: string; last_name: string }[]
    | null;
};

function providerName(
  profiles: CandidateProfileRow["profiles"],
): string {
  const provider = Array.isArray(profiles) ? profiles[0] : profiles;
  if (!provider) return "—";
  return `${provider.first_name} ${provider.last_name}`.trim();
}

function mapRow(row: CandidateProfileRow): CandidateProfileRecord {
  return {
    id: row.id,
    providerId: row.provider_id,
    providerName: providerName(row.profiles),
    displayName: row.display_name,
    title: row.title,
    summary: row.summary,
    skills: row.skills ?? [],
    status: row.status as ProfileStatus,
    portfolioUrl: row.portfolio_url,
    linkedInUrl: row.linkedin_url,
    managerNotes: row.manager_notes,
    resumeSourceText: row.resume_source_text,
    email: row.email,
    phone: row.phone,
    city: row.city,
    state: row.state,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const PROFILE_SELECT = `
  id,
  provider_id,
  display_name,
  title,
  summary,
  skills,
  status,
  portfolio_url,
  linkedin_url,
  manager_notes,
  resume_source_text,
  email,
  phone,
  city,
  state,
  created_at,
  updated_at,
  profiles!candidate_profiles_provider_id_fkey ( first_name, last_name )
`;

async function getActorOrganizationId(
  supabase: SupabaseClient,
  actorId: string,
): Promise<string> {
  const { data, error } = await supabase
    .from("profiles")
    .select("organization_id")
    .eq("id", actorId)
    .single();

  if (error || !data?.organization_id) {
    throw new ApiError(500, "Could not resolve organization");
  }

  return data.organization_id;
}

async function assertProfileProviderInOrg(
  supabase: SupabaseClient,
  organizationId: string,
  providerId: string,
): Promise<void> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", providerId)
    .eq("organization_id", organizationId)
    .eq("role", "profile_provider")
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new ApiError(400, "Profile provider not found in your organization");
  }
}

function normalizeSkills(skills?: string[]): string[] {
  if (!skills) return [];
  return skills
    .map((skill) => skill.trim())
    .filter(Boolean);
}

function assertValidStatus(status?: ProfileStatus) {
  if (status && !PROFILE_STATUSES.has(status)) {
    throw new ApiError(400, "Invalid profile status");
  }
}

export async function listProfileProviders(
  supabase: SupabaseClient,
): Promise<ProfileProviderOption[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, first_name, last_name")
    .eq("role", "profile_provider")
    .eq("status", "active")
    .order("last_name")
    .order("first_name");

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    email: row.email,
    name: `${row.first_name} ${row.last_name}`.trim(),
  }));
}

export async function listCandidateProfiles(
  supabase: SupabaseClient,
): Promise<CandidateProfileRecord[]> {
  const { data, error } = await supabase
    .from("candidate_profiles")
    .select(PROFILE_SELECT)
    .order("display_name");

  if (error) throw error;

  return (data as CandidateProfileRow[]).map(mapRow);
}

export async function getCandidateProfileById(
  supabase: SupabaseClient,
  profileId: string,
): Promise<CandidateProfileRecord | null> {
  const { data, error } = await supabase
    .from("candidate_profiles")
    .select(PROFILE_SELECT)
    .eq("id", profileId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return mapRow(data as CandidateProfileRow);
}

async function resolveProfileProviderId(
  supabase: SupabaseClient,
  organizationId: string,
  providerId?: string,
): Promise<string> {
  if (providerId?.trim()) {
    await assertProfileProviderInOrg(supabase, organizationId, providerId);
    return providerId;
  }

  const providers = await listProfileProviders(supabase);
  const defaultProvider = providers[0];
  if (!defaultProvider) {
    throw new ApiError(
      400,
      "No profile provider is set up. Add a Profile provider member in Members first.",
    );
  }

  return defaultProvider.id;
}

export async function createCandidateProfile(
  supabase: SupabaseClient,
  actorId: string,
  input: CreateCandidateProfileInput,
): Promise<CandidateProfileRecord> {
  const displayName = input.displayName.trim();
  const title = input.title.trim();

  if (!displayName || !title) {
    throw new ApiError(400, "Display name and title are required");
  }

  assertValidStatus(input.status);

  const organizationId = await getActorOrganizationId(supabase, actorId);
  const providerId = await resolveProfileProviderId(
    supabase,
    organizationId,
    input.providerId,
  );

  const { data, error } = await supabase
    .from("candidate_profiles")
    .insert({
      organization_id: organizationId,
      provider_id: providerId,
      display_name: displayName,
      title,
      summary: input.summary?.trim() || null,
      skills: normalizeSkills(input.skills),
      status: input.status ?? ProfileStatus.ACTIVE,
      portfolio_url: input.portfolioUrl?.trim() || null,
      linkedin_url: input.linkedInUrl?.trim() || null,
      manager_notes: input.managerNotes?.trim() || null,
      resume_source_text: input.resumeSourceText?.trim() || null,
      email: input.email?.trim() || null,
      phone: input.phone?.trim() || null,
      city: input.city?.trim() || null,
      state: input.state?.trim() || null,
    })
    .select(PROFILE_SELECT)
    .single();

  if (error || !data) {
    throw new ApiError(500, error?.message ?? "Failed to create profile");
  }

  return mapRow(data as CandidateProfileRow);
}

export async function updateCandidateProfile(
  supabase: SupabaseClient,
  actorId: string,
  profileId: string,
  input: UpdateCandidateProfileInput,
): Promise<CandidateProfileRecord> {
  const existing = await getCandidateProfileById(supabase, profileId);
  if (!existing) {
    throw new ApiError(404, "Profile not found");
  }

  assertValidStatus(input.status);

  const organizationId = await getActorOrganizationId(supabase, actorId);
  const patch: Record<string, unknown> = {};

  if (input.providerId !== undefined) {
    await assertProfileProviderInOrg(supabase, organizationId, input.providerId);
    patch.provider_id = input.providerId;
  }
  if (input.displayName !== undefined) {
    const displayName = input.displayName.trim();
    if (!displayName) throw new ApiError(400, "Display name is required");
    patch.display_name = displayName;
  }
  if (input.title !== undefined) {
    const title = input.title.trim();
    if (!title) throw new ApiError(400, "Title is required");
    patch.title = title;
  }
  if (input.summary !== undefined) patch.summary = input.summary?.trim() || null;
  if (input.skills !== undefined) patch.skills = normalizeSkills(input.skills);
  if (input.status !== undefined) patch.status = input.status;
  if (input.portfolioUrl !== undefined) {
    patch.portfolio_url = input.portfolioUrl?.trim() || null;
  }
  if (input.linkedInUrl !== undefined) {
    patch.linkedin_url = input.linkedInUrl?.trim() || null;
  }
  if (input.managerNotes !== undefined) {
    patch.manager_notes = input.managerNotes?.trim() || null;
  }
  if (input.resumeSourceText !== undefined) {
    patch.resume_source_text = input.resumeSourceText?.trim() || null;
  }
  if (input.email !== undefined) patch.email = input.email?.trim() || null;
  if (input.phone !== undefined) patch.phone = input.phone?.trim() || null;
  if (input.city !== undefined) patch.city = input.city?.trim() || null;
  if (input.state !== undefined) patch.state = input.state?.trim() || null;

  if (Object.keys(patch).length === 0) {
    return existing;
  }

  const { data, error } = await supabase
    .from("candidate_profiles")
    .update(patch)
    .eq("id", profileId)
    .select(PROFILE_SELECT)
    .single();

  if (error || !data) {
    throw new ApiError(500, error?.message ?? "Failed to update profile");
  }

  return mapRow(data as CandidateProfileRow);
}

async function cleanupCandidateProfileCaptures(
  supabase: SupabaseClient,
  profileId: string,
) {
  const { data: captures, error: queryError } = await supabase
    .from("application_captures")
    .select("storage_path")
    .eq("candidate_profile_id", profileId);

  if (queryError) throw queryError;

  const storagePaths = (captures ?? [])
    .map((row) => row.storage_path)
    .filter((path): path is string => Boolean(path));

  if (storagePaths.length > 0) {
    const { error: storageError } = await supabase.storage
      .from("application-proofs")
      .remove(storagePaths);
    if (storageError) throw storageError;
  }

  if ((captures ?? []).length > 0) {
    const { error: deleteError } = await supabase
      .from("application_captures")
      .delete()
      .eq("candidate_profile_id", profileId);
    if (deleteError) throw deleteError;
  }
}

export async function deleteCandidateProfile(
  supabase: SupabaseClient,
  profileId: string,
): Promise<void> {
  const existing = await getCandidateProfileById(supabase, profileId);
  if (!existing) {
    throw new ApiError(404, "Profile not found");
  }

  const { count, error: appCountError } = await supabase
    .from("applications")
    .select("id", { count: "exact", head: true })
    .eq("candidate_profile_id", profileId);

  if (appCountError) throw appCountError;
  if (count && count > 0) {
    throw new ApiError(
      409,
      "Cannot delete a profile with application history. Set status to Archived instead.",
    );
  }

  try {
    await cleanupCandidateProfileCaptures(supabase, profileId);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to remove linked captures";
    throw new ApiError(409, message);
  }

  const { error } = await supabase
    .from("candidate_profiles")
    .delete()
    .eq("id", profileId);

  if (error) {
    throw new ApiError(500, error.message);
  }
}
