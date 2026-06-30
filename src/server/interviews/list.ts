import type { SupabaseClient } from "@supabase/supabase-js";
import {
  inDashboardRange,
  resolveDashboardBounds,
  type DashboardDateRange,
} from "@/lib/dashboard/date-range";
import { interviewNeedsAction } from "@/lib/interviews/filters";
import { ApiError } from "@/server/http/errors";
import {
  InterviewOutcome,
  InterviewStatus,
  type InterviewOutcomeReason,
} from "@/types";
import type {
  InterviewListItem,
  InterviewListSort,
  InterviewListViewFilter,
  InterviewsListResponse,
} from "@/types/interviews-list";

interface InterviewQueryRow {
  id: string;
  application_id: string;
  caller_id: string | null;
  status: string;
  outcome: string;
  outcome_reason: string | null;
  outcome_reason_note: string | null;
  scheduled_at: string;
  timezone: string;
  meeting_link: string | null;
  recording_url: string | null;
  recruiter_name: string | null;
  profiles:
    | { first_name: string; last_name: string }
    | { first_name: string; last_name: string }[]
    | null;
  application: ApplicationJoin | ApplicationJoin[] | null;
}

interface ApplicationJoin {
  id: string;
  job_id: string;
  bidder_id: string;
  profiles:
    | { first_name: string; last_name: string; team_id: string | null }
    | { first_name: string; last_name: string; team_id: string | null }[]
    | null;
  candidate_profiles:
    | { display_name: string }
    | { display_name: string }[]
    | null;
  jobs:
    | { title: string; company: string; url: string }
    | { title: string; company: string; url: string }[]
    | null;
}

function unwrapRelation<T>(value: T | T[] | null): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function fullName(first: string, last: string) {
  return `${first} ${last}`.trim();
}

function mapInterviewStatus(status: string): InterviewStatus {
  switch (status) {
    case "scheduled":
      return InterviewStatus.SCHEDULED;
    case "completed":
      return InterviewStatus.COMPLETED;
    case "cancelled":
      return InterviewStatus.CANCELLED;
    case "no_show":
      return InterviewStatus.NO_SHOW;
    default:
      return InterviewStatus.SCHEDULED;
  }
}

function mapInterviewOutcome(outcome: string): InterviewOutcome {
  switch (outcome) {
    case "pending":
      return InterviewOutcome.PENDING;
    case "passed":
      return InterviewOutcome.PASSED;
    case "failed":
      return InterviewOutcome.FAILED;
    case "next_round":
      return InterviewOutcome.NEXT_ROUND;
    case "withdrawn":
      return InterviewOutcome.WITHDRAWN;
    default:
      return InterviewOutcome.PENDING;
  }
}

function mapOutcomeReason(
  reason: string | null,
): InterviewOutcomeReason | undefined {
  if (!reason) return undefined;
  return reason as InterviewOutcomeReason;
}

function matchesTeam(
  bidder: { team_id: string | null } | null,
  teamId: string | null,
) {
  if (!teamId) return true;
  return bidder?.team_id === teamId;
}

function mapInterviewRow(
  row: InterviewQueryRow,
  scope: { teamId: string | null; callerId: string | null },
): InterviewListItem | null {
  const application = unwrapRelation(row.application);
  if (!application) return null;

  const bidder = unwrapRelation(application.profiles);
  const profile = unwrapRelation(application.candidate_profiles);
  const job = unwrapRelation(application.jobs);
  const caller = unwrapRelation(row.profiles);

  if (!bidder || !profile || !job) return null;

  if (scope.callerId && row.caller_id !== scope.callerId) return null;
  if (!matchesTeam(bidder, scope.teamId)) return null;

  return {
    id: row.id,
    applicationId: row.application_id,
    callerId: row.caller_id ?? undefined,
    callerName: caller ? fullName(caller.first_name, caller.last_name) : "Unassigned",
    jobId: application.job_id,
    jobUrl: job.url,
    jobTitle: job.title,
    company: job.company,
    profileName: profile.display_name,
    status: mapInterviewStatus(row.status),
    outcome: mapInterviewOutcome(row.outcome),
    outcomeReason: mapOutcomeReason(row.outcome_reason),
    outcomeReasonNote: row.outcome_reason_note ?? undefined,
    scheduledAt: row.scheduled_at,
    timezone: row.timezone,
    meetingLink: row.meeting_link ?? undefined,
    recordingUrl: row.recording_url ?? undefined,
    recruiterName: row.recruiter_name ?? undefined,
  };
}

export async function listInterviews(
  supabase: SupabaseClient,
  options: {
    teamId: string | null;
    callerId: string | null;
    range: DashboardDateRange;
    customFrom?: string;
    customTo?: string;
    viewFilter: InterviewListViewFilter;
    sort: InterviewListSort;
  },
): Promise<InterviewsListResponse> {
  const { start, end, label: periodLabel } = resolveDashboardBounds(
    options.range,
    options.customFrom,
    options.customTo,
  );

  const { data, error } = await supabase
    .from("interviews")
    .select(
      `
      id,
      application_id,
      caller_id,
      status,
      outcome,
      outcome_reason,
      outcome_reason_note,
      scheduled_at,
      timezone,
      meeting_link,
      recording_url,
      recruiter_name,
      profiles!interviews_caller_id_fkey (
        first_name,
        last_name
      ),
      application:applications!inner (
        id,
        job_id,
        bidder_id,
        profiles!applications_bidder_id_fkey (
          first_name,
          last_name,
          team_id
        ),
        candidate_profiles!inner (
          display_name
        ),
        jobs!inner (
          title,
          company,
          url
        )
      )
    `,
    )
    .order("scheduled_at", { ascending: false });

  if (error) {
    throw new ApiError(500, error.message);
  }

  let interviews = (data as InterviewQueryRow[])
    .map((row) =>
      mapInterviewRow(row, {
        teamId: options.teamId,
        callerId: options.callerId,
      }),
    )
    .filter((row): row is InterviewListItem => row !== null);

  interviews = interviews.filter((row) =>
    inDashboardRange(row.scheduledAt, start, end),
  );

  if (options.viewFilter === "needs-action") {
    interviews = interviews.filter(interviewNeedsAction);
  }

  interviews.sort((a, b) => {
    const diff =
      new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime();
    return options.sort === "newest" ? diff : -diff;
  });

  return { interviews, periodLabel };
}
