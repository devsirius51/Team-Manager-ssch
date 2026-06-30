import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ApplicationStatus,
  InterviewOutcome,
  InterviewStatus,
  ProfileStatus,
  UserRole,
} from "@/types";
import type {
  BidderRosterRow,
  CallerRosterRow,
  ProfileRosterRow,
  TeamRosterResponse,
  TeamSummary,
} from "@/types/roster";

const TERMINAL_APPLICATION_STATUSES: ApplicationStatus[] = [
  ApplicationStatus.WON,
  ApplicationStatus.LOST,
  ApplicationStatus.WITHDRAWN,
];

function fullName(first: string, last: string) {
  return `${first} ${last}`.trim();
}

export async function listTeams(
  supabase: SupabaseClient,
): Promise<TeamSummary[]> {
  const { data: teams, error } = await supabase
    .from("teams")
    .select("id, name, manager_id")
    .order("name");

  if (error) throw error;

  const { data: members, error: membersError } = await supabase
    .from("profiles")
    .select("team_id")
    .in("role", ["bidder", "caller", "manager"])
    .eq("status", "active");

  if (membersError) throw membersError;

  const counts = new Map<string, number>();
  for (const member of members ?? []) {
    if (!member.team_id) continue;
    counts.set(member.team_id, (counts.get(member.team_id) ?? 0) + 1);
  }

  return (teams ?? []).map((team) => ({
    id: team.id,
    name: team.name,
    managerId: team.manager_id,
    memberCount: counts.get(team.id) ?? 0,
  }));
}

export async function getTeamRoster(
  supabase: SupabaseClient,
  teamId: string | null,
): Promise<TeamRosterResponse> {
  let memberQuery = supabase
    .from("profiles")
    .select(
      `
      id,
      email,
      first_name,
      last_name,
      role,
      team_id,
      teams!profiles_team_id_fkey ( name )
    `,
    )
    .in("role", [UserRole.BIDDER, UserRole.CALLER])
    .eq("status", "active");

  if (teamId) {
    memberQuery = memberQuery.eq("team_id", teamId);
  }

  const { data: members, error: membersError } = await memberQuery;
  if (membersError) throw membersError;

  const memberIds = (members ?? []).map((m) => m.id);
  const bidderIds = (members ?? [])
    .filter((m) => m.role === UserRole.BIDDER)
    .map((m) => m.id);

  const { data: candidateProfiles, error: profilesError } = await supabase
    .from("candidate_profiles")
    .select(
      `
      id,
      display_name,
      title,
      status,
      provider:profiles!candidate_profiles_provider_id_fkey (
        first_name,
        last_name
      )
    `,
    )
    .order("display_name");

  if (profilesError) throw profilesError;

  const { data: assignments, error: assignmentsError } = await supabase
    .from("profile_bidder_assignments")
    .select("candidate_profile_id, bidder_id");

  if (assignmentsError) throw assignmentsError;

  const { data: applications, error: appsError } = await supabase
    .from("applications")
    .select("id, bidder_id, candidate_profile_id, status");

  if (appsError) throw appsError;

  const { data: interviews, error: interviewsError } = await supabase
    .from("interviews")
    .select("id, application_id, caller_id, status, outcome");

  if (interviewsError) throw interviewsError;

  const apps = applications ?? [];
  const ints = interviews ?? [];
  const scopedMembers = teamId
    ? (members ?? []).filter((m) => m.team_id === teamId)
    : (members ?? []);

  const profiles: ProfileRosterRow[] = (candidateProfiles ?? []).map((profile) => {
    const provider = Array.isArray(profile.provider)
      ? profile.provider[0]
      : profile.provider;
    const profileApps = apps.filter(
      (app) => app.candidate_profile_id === profile.id,
    );

    return {
      id: profile.id,
      displayName: profile.display_name,
      providerName: provider
        ? fullName(provider.first_name, provider.last_name)
        : "—",
      title: profile.title,
      status: profile.status as ProfileStatus,
      activeApplications: profileApps.filter(
        (app) => !TERMINAL_APPLICATION_STATUSES.includes(app.status as ApplicationStatus),
      ).length,
      wins: profileApps.filter((app) => app.status === ApplicationStatus.WON)
        .length,
      assignedBidderIds: (assignments ?? [])
        .filter((row) => row.candidate_profile_id === profile.id)
        .map((row) => row.bidder_id)
        .filter((id) => !teamId || bidderIds.includes(id)),
    };
  });

  const bidders: BidderRosterRow[] = scopedMembers
    .filter((member) => member.role === UserRole.BIDDER)
    .map((bidder) => {
      const team = Array.isArray(bidder.teams) ? bidder.teams[0] : bidder.teams;
      const bidderApps = apps.filter((app) => app.bidder_id === bidder.id);
      const assignedProfileIds = (assignments ?? [])
        .filter((row) => row.bidder_id === bidder.id)
        .map((row) => row.candidate_profile_id);

      const profileNames = (candidateProfiles ?? [])
        .filter((profile) => assignedProfileIds.includes(profile.id))
        .map((profile) => profile.display_name);

      return {
        id: bidder.id,
        name: fullName(bidder.first_name, bidder.last_name),
        email: bidder.email,
        teamName: team?.name ?? "—",
        profiles: profileNames,
        totalApplications: bidderApps.length,
        activeApplications: bidderApps.filter(
          (app) =>
            !TERMINAL_APPLICATION_STATUSES.includes(app.status as ApplicationStatus),
        ).length,
      };
    });

  const callers: CallerRosterRow[] = scopedMembers
    .filter((member) => member.role === UserRole.CALLER)
    .map((caller) => {
      const team = Array.isArray(caller.teams) ? caller.teams[0] : caller.teams;
      const callerInterviews = ints.filter((row) => row.caller_id === caller.id);
      const completed = callerInterviews.filter(
        (row) => row.status === InterviewStatus.COMPLETED,
      );
      const passed = completed.filter(
        (row) =>
          row.outcome === InterviewOutcome.PASSED ||
          row.outcome === InterviewOutcome.NEXT_ROUND,
      );

      return {
        id: caller.id,
        name: fullName(caller.first_name, caller.last_name),
        email: caller.email,
        teamName: team?.name ?? "—",
        scheduledInterviews: callerInterviews.filter(
          (row) => row.status === InterviewStatus.SCHEDULED,
        ).length,
        pendingOutcomes: callerInterviews.filter(
          (row) => row.outcome === InterviewOutcome.PENDING,
        ).length,
        completedInterviews: completed.length,
        passRate:
          completed.length === 0
            ? 0
            : Math.round((passed.length / completed.length) * 100),
      };
    });

  return { profiles, bidders, callers };
}
