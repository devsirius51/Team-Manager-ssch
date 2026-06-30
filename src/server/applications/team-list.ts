import type { SupabaseClient } from "@supabase/supabase-js";
import {
  inDashboardRange,
  resolveDashboardBounds,
  type DashboardDateRange,
} from "@/lib/dashboard/date-range";
import {
  filterTeamApplications,
  summarizeTeamApplications,
  type TeamApplicationFilters,
} from "@/lib/team-applications/utils";
import { ApiError } from "@/server/http/errors";
import {
  ApplicationStatus,
  InterviewStatus,
  UserRole,
} from "@/types";
import type {
  TeamApplicationBidderOption,
  TeamApplicationInterviewSummary,
  TeamApplicationProfileOption,
  TeamApplicationRow,
  TeamApplicationsResponse,
} from "@/types/team-applications";
import { mapApplicationResume } from "@/lib/applications/resume";

interface ApplicationQueryRow {
  id: string;
  job_id: string;
  candidate_profile_id: string;
  bidder_id: string;
  status: string;
  submitted_at: string | null;
  updated_at: string;
  offered_at: string | null;
  resume_file_name: string | null;
  resume_label: string | null;
  resume_storage_path: string | null;
  job_description_snapshot: string | null;
  jobs: { title: string; company: string; url: string } | { title: string; company: string; url: string }[] | null;
  candidate_profiles:
    | { display_name: string }
    | { display_name: string }[]
    | null;
  profiles:
    | { first_name: string; last_name: string; team_id: string | null }
    | { first_name: string; last_name: string; team_id: string | null }[]
    | null;
}

interface InterviewQueryRow {
  application_id: string;
  scheduled_at: string;
  timezone: string;
  status: string;
  profiles:
    | { first_name: string; last_name: string }
    | { first_name: string; last_name: string }[]
    | null;
}

function unwrapRelation<T>(value: T | T[] | null): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function fullName(first: string, last: string) {
  return `${first} ${last}`.trim();
}

function mapApplicationStatus(status: string): ApplicationStatus {
  switch (status) {
    case "draft":
      return ApplicationStatus.DRAFT;
    case "submitted":
      return ApplicationStatus.SUBMITTED;
    case "recruiter_replied":
      return ApplicationStatus.RECRUITER_REPLIED;
    case "interview_scheduled":
      return ApplicationStatus.INTERVIEW_SCHEDULED;
    case "interview_done":
      return ApplicationStatus.INTERVIEW_DONE;
    case "won":
      return ApplicationStatus.WON;
    case "lost":
      return ApplicationStatus.LOST;
    case "withdrawn":
      return ApplicationStatus.WITHDRAWN;
    default:
      return ApplicationStatus.SUBMITTED;
  }
}

function buildPrimaryInterviewMap(
  interviews: InterviewQueryRow[],
): Map<string, TeamApplicationInterviewSummary> {
  const byApplication = new Map<string, InterviewQueryRow[]>();

  for (const interview of interviews) {
    const list = byApplication.get(interview.application_id) ?? [];
    list.push(interview);
    byApplication.set(interview.application_id, list);
  }

  const result = new Map<string, TeamApplicationInterviewSummary>();

  for (const [applicationId, rows] of byApplication) {
    const primary =
      rows.find((row) => row.status === InterviewStatus.SCHEDULED) ?? rows[0];
    if (!primary) continue;

    const caller = unwrapRelation(primary.profiles);
    result.set(applicationId, {
      callerName: caller ? fullName(caller.first_name, caller.last_name) : "Unassigned",
      scheduledAt: primary.scheduled_at,
      timezone: primary.timezone,
    });
  }

  return result;
}

function mapApplicationRow(
  row: ApplicationQueryRow,
  primaryInterviews: Map<string, TeamApplicationInterviewSummary>,
): TeamApplicationRow | null {
  const job = unwrapRelation(row.jobs);
  const profile = unwrapRelation(row.candidate_profiles);
  const bidder = unwrapRelation(row.profiles);

  if (!job || !profile || !bidder) return null;

  const submittedAt = row.submitted_at ?? row.updated_at;
  const resumeUsed = mapApplicationResume(row);

  return {
    id: row.id,
    jobId: row.job_id,
    jobUrl: job.url,
    profileId: row.candidate_profile_id,
    bidderId: row.bidder_id,
    bidderName: fullName(bidder.first_name, bidder.last_name),
    status: mapApplicationStatus(row.status),
    jobTitle: job.title,
    company: job.company,
    profileName: profile.display_name,
    resumeUsed,
    submittedAt,
    updatedAt: row.updated_at,
    offeredAt: row.offered_at ?? undefined,
    primaryInterview: primaryInterviews.get(row.id),
  };
}

async function loadFilterOptions(
  supabase: SupabaseClient,
  teamId: string | null,
): Promise<{
  bidders: TeamApplicationBidderOption[];
  profiles: TeamApplicationProfileOption[];
}> {
  let bidderQuery = supabase
    .from("profiles")
    .select("id, first_name, last_name")
    .eq("role", UserRole.BIDDER)
    .eq("status", "active")
    .order("first_name");

  if (teamId) {
    bidderQuery = bidderQuery.eq("team_id", teamId);
  }

  const [biddersResult, profilesResult] = await Promise.all([
    bidderQuery,
    supabase
      .from("candidate_profiles")
      .select("id, display_name")
      .neq("status", "archived")
      .order("display_name"),
  ]);

  if (biddersResult.error) throw new ApiError(500, biddersResult.error.message);
  if (profilesResult.error) throw new ApiError(500, profilesResult.error.message);

  return {
    bidders: (biddersResult.data ?? []).map((row) => ({
      id: row.id,
      name: fullName(row.first_name, row.last_name),
    })),
    profiles: (profilesResult.data ?? []).map((row) => ({
      id: row.id,
      displayName: row.display_name,
    })),
  };
}

export async function listTeamApplications(
  supabase: SupabaseClient,
  teamId: string | null,
  range: DashboardDateRange,
  customFrom: string | undefined,
  customTo: string | undefined,
  filters: TeamApplicationFilters,
): Promise<TeamApplicationsResponse> {
  const { start, end, label: periodLabel } = resolveDashboardBounds(
    range,
    customFrom,
    customTo,
  );

  const { data, error } = await supabase
    .from("applications")
    .select(
      `
      id,
      job_id,
      candidate_profile_id,
      bidder_id,
      status,
      submitted_at,
      updated_at,
      offered_at,
      resume_file_name,
      resume_label,
      resume_storage_path,
      job_description_snapshot,
      jobs!inner (
        title,
        company,
        url
      ),
      candidate_profiles!inner (
        display_name
      ),
      profiles!applications_bidder_id_fkey (
        first_name,
        last_name,
        team_id
      )
    `,
    )
    .neq("status", "draft");

  if (error) throw new ApiError(500, error.message);

  const applicationRows = (data ?? []) as ApplicationQueryRow[];

  const teamScopedRows = teamId
    ? applicationRows.filter((row) => {
        const bidder = unwrapRelation(row.profiles);
        return bidder?.team_id === teamId;
      })
    : applicationRows;

  const inPeriodRows = teamScopedRows.filter((row) => {
    const submittedAt = row.submitted_at ?? row.updated_at;
    return inDashboardRange(submittedAt, start, end);
  });

  const applicationIds = inPeriodRows.map((row) => row.id);
  let primaryInterviews = new Map<string, TeamApplicationInterviewSummary>();

  if (applicationIds.length > 0) {
    const { data: interviews, error: interviewsError } = await supabase
      .from("interviews")
      .select(
        `
        application_id,
        scheduled_at,
        timezone,
        status,
        profiles!interviews_caller_id_fkey (
          first_name,
          last_name
        )
      `,
      )
      .in("application_id", applicationIds);

    if (interviewsError) throw new ApiError(500, interviewsError.message);
    primaryInterviews = buildPrimaryInterviewMap(
      (interviews ?? []) as InterviewQueryRow[],
    );
  }

  const appsInPeriod: TeamApplicationRow[] = inPeriodRows
    .map((row) => mapApplicationRow(row, primaryInterviews))
    .filter((row): row is TeamApplicationRow => row !== null);

  const summary = summarizeTeamApplications(appsInPeriod);
  const applications = filterTeamApplications(appsInPeriod, filters);
  const { bidders, profiles } = await loadFilterOptions(supabase, teamId);

  return {
    applications,
    summary,
    bidders,
    profiles,
    periodLabel,
  };
}
