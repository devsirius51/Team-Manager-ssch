import type { SupabaseClient } from "@supabase/supabase-js";
import { isManagerLike } from "@/lib/auth/scope";
import { ApiError } from "@/server/http/errors";
import {
  ApplicationStatus,
  Profile,
  ProfileStatus,
  UserRole,
} from "@/types";
import type { JobPoolProfile } from "@/types/jobs-pool";

const TERMINAL_APPLICATION_STATUSES: ApplicationStatus[] = [
  ApplicationStatus.WON,
  ApplicationStatus.LOST,
  ApplicationStatus.WITHDRAWN,
];

function fullName(first: string, last: string) {
  return `${first} ${last}`.trim();
}

function unwrapRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function loadBidderPoolProfiles(
  supabase: SupabaseClient,
  bidderId: string,
): Promise<JobPoolProfile[]> {
  const { data, error } = await supabase
    .from("profile_bidder_assignments")
    .select(
      `
      candidate_profiles!inner (
        id,
        display_name,
        title,
        status
      )
    `,
    )
    .eq("bidder_id", bidderId);

  if (error) throw new ApiError(500, error.message);

  return (data ?? [])
    .map((row) => {
      const profile = unwrapRelation(row.candidate_profiles);
      if (!profile || profile.status === "archived") return null;
      return {
        id: profile.id,
        displayName: profile.display_name,
        title: profile.title,
        status: profile.status as ProfileStatus,
      };
    })
    .filter((profile): profile is JobPoolProfile => profile !== null);
}

async function loadAllOrgPoolProfiles(
  supabase: SupabaseClient,
): Promise<JobPoolProfile[]> {
  const { data, error } = await supabase
    .from("candidate_profiles")
    .select("id, display_name, title, status")
    .neq("status", "archived")
    .order("display_name");

  if (error) throw new ApiError(500, error.message);

  return (data ?? []).map((row) => ({
    id: row.id,
    displayName: row.display_name,
    title: row.title,
    status: row.status as ProfileStatus,
  }));
}

/** Pool profiles visible when applying — all bench profiles for managers/admins. */
export async function loadApplicatorPoolProfiles(
  supabase: SupabaseClient,
  userId: string,
  role: UserRole,
): Promise<JobPoolProfile[]> {
  if (isManagerLike(role)) {
    return loadAllOrgPoolProfiles(supabase);
  }
  return loadBidderPoolProfiles(supabase, userId);
}

/** Whether this user may apply or tag status for the given bench profile. */
export async function applicatorHasProfileAccess(
  supabase: SupabaseClient,
  userId: string,
  role: UserRole,
  profileId: string,
): Promise<boolean> {
  if (isManagerLike(role)) {
    const { data, error } = await supabase
      .from("candidate_profiles")
      .select("id")
      .eq("id", profileId)
      .neq("status", "archived")
      .maybeSingle();

    if (error) throw new ApiError(500, error.message);
    return Boolean(data);
  }

  const { data, error } = await supabase
    .from("profile_bidder_assignments")
    .select("id")
    .eq("bidder_id", userId)
    .eq("candidate_profile_id", profileId)
    .maybeSingle();

  if (error) throw new ApiError(500, error.message);
  return Boolean(data);
}

export async function listBidderAssignedProfiles(
  supabase: SupabaseClient,
  bidderId: string,
): Promise<Profile[]> {
  const [{ data: rows, error: rowsError }, { data: apps, error: appsError }, { data: interviews, error: interviewsError }] =
    await Promise.all([
      supabase
        .from("profile_bidder_assignments")
        .select(
          `
          candidate_profiles!inner (
            id,
            display_name,
            title,
            summary,
            skills,
            status,
            portfolio_url,
            linkedin_url,
            provider:profiles!candidate_profiles_provider_id_fkey (
              id,
              first_name,
              last_name
            )
          )
        `,
        )
        .eq("bidder_id", bidderId),
      supabase
        .from("applications")
        .select("candidate_profile_id, status")
        .eq("bidder_id", bidderId),
      supabase
        .from("interviews")
        .select(
          `
          applications!inner (
            candidate_profile_id,
            bidder_id
          )
        `,
        )
        .eq("applications.bidder_id", bidderId),
    ]);

  if (rowsError) throw new ApiError(500, rowsError.message);
  if (appsError) throw new ApiError(500, appsError.message);
  if (interviewsError) throw new ApiError(500, interviewsError.message);

  const appsByProfile = new Map<string, { status: string }[]>();
  for (const app of apps ?? []) {
    const current = appsByProfile.get(app.candidate_profile_id) ?? [];
    current.push({ status: app.status });
    appsByProfile.set(app.candidate_profile_id, current);
  }

  const interviewsByProfile = new Map<string, number>();
  for (const row of interviews ?? []) {
    const application = unwrapRelation(row.applications);
    if (!application) continue;
    const profileId = application.candidate_profile_id;
    interviewsByProfile.set(profileId, (interviewsByProfile.get(profileId) ?? 0) + 1);
  }

  return (rows ?? [])
    .map((row): Profile | null => {
      const candidate = unwrapRelation(row.candidate_profiles);
      if (!candidate || candidate.status === "archived") return null;

      const provider = unwrapRelation(candidate.provider);
      const profileApps = appsByProfile.get(candidate.id) ?? [];
      const submittedApps = profileApps.filter(
        (app) => app.status !== ApplicationStatus.DRAFT,
      );

      const profile: Profile = {
        id: candidate.id,
        providerId: provider?.id ?? "",
        providerName: provider
          ? fullName(provider.first_name, provider.last_name)
          : "—",
        displayName: candidate.display_name,
        title: candidate.title,
        summary: candidate.summary ?? "",
        skills: candidate.skills ?? [],
        status: candidate.status as ProfileStatus,
        projectCount: 0,
        stats: {
          totalApplications: submittedApps.length,
          activeApplications: submittedApps.filter(
            (app) =>
              !TERMINAL_APPLICATION_STATUSES.includes(
                app.status as ApplicationStatus,
              ),
          ).length,
          interviews: interviewsByProfile.get(candidate.id) ?? 0,
          wins: submittedApps.filter(
            (app) => app.status === ApplicationStatus.WON,
          ).length,
        },
      };

      if (candidate.portfolio_url) {
        profile.portfolioUrl = candidate.portfolio_url;
      }
      if (candidate.linkedin_url) {
        profile.linkedInUrl = candidate.linkedin_url;
      }

      return profile;
    })
    .filter((profile): profile is Profile => profile !== null)
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

const CANDIDATE_PROFILE_SELECT = `
  id,
  display_name,
  title,
  summary,
  skills,
  status,
  portfolio_url,
  linkedin_url,
  provider:profiles!candidate_profiles_provider_id_fkey (
    id,
    first_name,
    last_name
  )
`;

function mapCandidateToProfile(
  candidate: {
    id: string;
    display_name: string;
    title: string;
    summary: string | null;
    skills: string[] | null;
    status: string;
    portfolio_url: string | null;
    linkedin_url: string | null;
    provider: { id: string; first_name: string; last_name: string } | { id: string; first_name: string; last_name: string }[] | null;
  },
  appsByProfile: Map<string, { status: string }[]>,
  interviewsByProfile: Map<string, number>,
): Profile | null {
  if (candidate.status === "archived") return null;

  const provider = unwrapRelation(candidate.provider);
  const profileApps = appsByProfile.get(candidate.id) ?? [];
  const submittedApps = profileApps.filter(
    (app) => app.status !== ApplicationStatus.DRAFT,
  );

  const profile: Profile = {
    id: candidate.id,
    providerId: provider?.id ?? "",
    providerName: provider
      ? fullName(provider.first_name, provider.last_name)
      : "—",
    displayName: candidate.display_name,
    title: candidate.title,
    summary: candidate.summary ?? "",
    skills: candidate.skills ?? [],
    status: candidate.status as ProfileStatus,
    projectCount: 0,
    stats: {
      totalApplications: submittedApps.length,
      activeApplications: submittedApps.filter(
        (app) =>
          !TERMINAL_APPLICATION_STATUSES.includes(
            app.status as ApplicationStatus,
          ),
      ).length,
      interviews: interviewsByProfile.get(candidate.id) ?? 0,
      wins: submittedApps.filter(
        (app) => app.status === ApplicationStatus.WON,
      ).length,
    },
  };

  if (candidate.portfolio_url) {
    profile.portfolioUrl = candidate.portfolio_url;
  }
  if (candidate.linkedin_url) {
    profile.linkedInUrl = candidate.linkedin_url;
  }

  return profile;
}

async function loadApplicatorStats(
  supabase: SupabaseClient,
  applicatorId: string,
) {
  const [{ data: apps, error: appsError }, { data: interviews, error: interviewsError }] =
    await Promise.all([
      supabase
        .from("applications")
        .select("candidate_profile_id, status")
        .eq("bidder_id", applicatorId),
      supabase
        .from("interviews")
        .select(
          `
          applications!inner (
            candidate_profile_id,
            bidder_id
          )
        `,
        )
        .eq("applications.bidder_id", applicatorId),
    ]);

  if (appsError) throw new ApiError(500, appsError.message);
  if (interviewsError) throw new ApiError(500, interviewsError.message);

  const appsByProfile = new Map<string, { status: string }[]>();
  for (const app of apps ?? []) {
    const current = appsByProfile.get(app.candidate_profile_id) ?? [];
    current.push({ status: app.status });
    appsByProfile.set(app.candidate_profile_id, current);
  }

  const interviewsByProfile = new Map<string, number>();
  for (const row of interviews ?? []) {
    const application = unwrapRelation(row.applications);
    if (!application) continue;
    const profileId = application.candidate_profile_id;
    interviewsByProfile.set(profileId, (interviewsByProfile.get(profileId) ?? 0) + 1);
  }

  return { appsByProfile, interviewsByProfile };
}

async function listManagerLikeApplicatorProfiles(
  supabase: SupabaseClient,
  applicatorId: string,
): Promise<Profile[]> {
  const [{ data: candidates, error: candidatesError }, stats] = await Promise.all([
    supabase
      .from("candidate_profiles")
      .select(CANDIDATE_PROFILE_SELECT)
      .neq("status", ProfileStatus.ARCHIVED)
      .order("display_name"),
    loadApplicatorStats(supabase, applicatorId),
  ]);

  if (candidatesError) throw new ApiError(500, candidatesError.message);

  return (candidates ?? [])
    .map((candidate) =>
      mapCandidateToProfile(candidate, stats.appsByProfile, stats.interviewsByProfile),
    )
    .filter((profile): profile is Profile => profile !== null);
}

/** Profiles the user may apply or generate resumes with. */
export async function listApplicatorProfiles(
  supabase: SupabaseClient,
  userId: string,
  role: UserRole,
): Promise<Profile[]> {
  if (isManagerLike(role)) {
    return listManagerLikeApplicatorProfiles(supabase, userId);
  }
  return listBidderAssignedProfiles(supabase, userId);
}
