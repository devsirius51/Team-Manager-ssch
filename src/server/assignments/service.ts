import type { SupabaseClient } from "@supabase/supabase-js";
import { canApplyForJobs } from "@/lib/auth/scope";
import { ApiError } from "@/server/http/errors";
import { ProfileStatus, UserRole } from "@/types";
import type {
  InterviewAssignmentRow,
  ProfileAssignmentsResponse,
} from "@/types/roster";

function fullName(first: string, last: string) {
  return `${first} ${last}`.trim();
}

export async function getProfileAssignments(
  supabase: SupabaseClient,
  teamId: string | null,
): Promise<ProfileAssignmentsResponse> {
  let applicatorQuery = supabase
    .from("profiles")
    .select("id, email, first_name, last_name, role")
    .in("role", [
      UserRole.BIDDER,
      UserRole.MANAGER,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ])
    .eq("status", "active")
    .order("first_name");

  if (teamId) {
    applicatorQuery = applicatorQuery.eq("team_id", teamId);
  }

  const [{ data: applicators, error: applicatorsError }, { data: profiles, error: profilesError }, { data: assignments, error: assignmentsError }] =
    await Promise.all([
      applicatorQuery,
      supabase
        .from("candidate_profiles")
        .select("id, display_name, title, status")
        .eq("status", ProfileStatus.ACTIVE)
        .order("display_name"),
      supabase
        .from("profile_bidder_assignments")
        .select("bidder_id, candidate_profile_id"),
    ]);

  if (applicatorsError) throw applicatorsError;
  if (profilesError) throw profilesError;
  if (assignmentsError) throw assignmentsError;

  const assignmentMap = new Map<string, string[]>();
  for (const row of assignments ?? []) {
    const current = assignmentMap.get(row.bidder_id) ?? [];
    current.push(row.candidate_profile_id);
    assignmentMap.set(row.bidder_id, current);
  }

  return {
    profiles: (profiles ?? []).map((profile) => ({
      id: profile.id,
      displayName: profile.display_name,
      title: profile.title,
      status: profile.status as ProfileStatus,
    })),
    bidders: (applicators ?? []).map((member) => ({
      id: member.id,
      name: fullName(member.first_name, member.last_name),
      email: member.email,
      role: member.role as UserRole,
      assignedProfileIds: assignmentMap.get(member.id) ?? [],
    })),
  };
}

export async function addProfileAssignment(
  supabase: SupabaseClient,
  actorId: string,
  organizationId: string,
  bidderId: string,
  candidateProfileId: string,
) {
  const { data: assignee, error: assigneeError } = await supabase
    .from("profiles")
    .select("id, role, status")
    .eq("id", bidderId)
    .maybeSingle();

  if (assigneeError) throw assigneeError;
  if (!assignee) {
    throw new ApiError(404, "Team member not found");
  }
  if (assignee.status !== "active") {
    throw new ApiError(400, "Cannot assign profiles to an inactive account");
  }
  if (!canApplyForJobs(assignee.role as UserRole)) {
    throw new ApiError(400, "Profile assignments are only for bidders, managers, and admins");
  }

  const { error } = await supabase.from("profile_bidder_assignments").insert({
    organization_id: organizationId,
    bidder_id: bidderId,
    candidate_profile_id: candidateProfileId,
    assigned_by_id: actorId,
  });

  if (error) {
    if (error.code === "23505") {
      return false;
    }
    throw error;
  }

  return true;
}

export async function removeProfileAssignment(
  supabase: SupabaseClient,
  bidderId: string,
  candidateProfileId: string,
) {
  const { error } = await supabase
    .from("profile_bidder_assignments")
    .delete()
    .eq("bidder_id", bidderId)
    .eq("candidate_profile_id", candidateProfileId);

  if (error) throw error;
}

export async function getInterviewAssignments(
  supabase: SupabaseClient,
  teamId: string | null,
): Promise<InterviewAssignmentRow[]> {
  let callerQuery = supabase
    .from("profiles")
    .select("id, email, first_name, last_name")
    .eq("role", UserRole.CALLER)
    .eq("status", "active")
    .order("first_name");

  if (teamId) {
    callerQuery = callerQuery.eq("team_id", teamId);
  }

  const [{ data: callers, error: callersError }, { data: interviews, error: interviewsError }] =
    await Promise.all([
      callerQuery,
      supabase
        .from("interviews")
        .select(
          `
          id,
          application_id,
          caller_id,
          scheduled_at,
          timezone,
          status,
          caller:profiles!interviews_caller_id_fkey (
            first_name,
            last_name
          ),
          application:applications (
            id,
            bidder_id,
            bidder:profiles!applications_bidder_id_fkey (
              first_name,
              last_name,
              team_id
            ),
            candidate_profile:candidate_profiles (
              display_name
            ),
            job:jobs (
              title,
              company
            )
          )
        `,
        )
        .eq("status", "scheduled")
        .order("scheduled_at"),
    ]);

  if (callersError) throw callersError;
  if (interviewsError) throw interviewsError;

  const callerOptions = (callers ?? []).map((caller) => ({
    id: caller.id,
    name: fullName(caller.first_name, caller.last_name),
    email: caller.email,
  }));

  const callerNameById = new Map(
    callerOptions.map((caller) => [caller.id, caller.name]),
  );

  return (interviews ?? [])
    .map((row) => {
      const application = Array.isArray(row.application)
        ? row.application[0]
        : row.application;
      if (!application) return null;

      const bidder = Array.isArray(application.bidder)
        ? application.bidder[0]
        : application.bidder;
      if (teamId && bidder?.team_id !== teamId) return null;

      const candidateProfile = Array.isArray(application.candidate_profile)
        ? application.candidate_profile[0]
        : application.candidate_profile;
      const job = Array.isArray(application.job)
        ? application.job[0]
        : application.job;

      const callerProfile = Array.isArray(row.caller)
        ? row.caller[0]
        : row.caller;

      const callerId = row.caller_id;
      const hasCaller = Boolean(callerId);
      const callerName = callerProfile
        ? fullName(callerProfile.first_name, callerProfile.last_name)
        : callerId
          ? (callerNameById.get(callerId) ?? "Assigned caller")
          : null;

      return {
        interview: {
          id: row.id,
          applicationId: row.application_id,
          callerId,
          callerName,
          jobTitle: job?.title ?? "—",
          company: job?.company ?? "—",
          profileName: candidateProfile?.display_name ?? "—",
          scheduledAt: row.scheduled_at,
          timezone: row.timezone,
          status: row.status,
        },
        application: bidder
          ? {
              id: application.id,
              bidderId: application.bidder_id,
              bidderName: fullName(bidder.first_name, bidder.last_name),
            }
          : null,
        callers: callerOptions,
        hasCaller,
      } satisfies InterviewAssignmentRow;
    })
    .filter((row): row is InterviewAssignmentRow => row !== null);
}

export async function assignInterviewCaller(
  supabase: SupabaseClient,
  interviewId: string,
  callerId: string,
) {
  const { data: caller, error: callerError } = await supabase
    .from("profiles")
    .select("id, role, status")
    .eq("id", callerId)
    .maybeSingle();

  if (callerError) {
    throw new ApiError(500, callerError.message);
  }
  if (!caller) {
    throw new ApiError(404, "Caller not found");
  }
  if (caller.role !== UserRole.CALLER || caller.status !== "active") {
    throw new ApiError(400, "Selected user is not an active caller");
  }

  const { data, error } = await supabase
    .from("interviews")
    .update({ caller_id: callerId })
    .eq("id", interviewId)
    .select("id, caller_id")
    .maybeSingle();

  if (error) {
    throw new ApiError(500, error.message);
  }
  if (!data) {
    throw new ApiError(404, "Interview not found");
  }
}
