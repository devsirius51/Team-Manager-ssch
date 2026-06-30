import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/server/http/errors";
import { ApplicationStatus } from "@/types";
import type {
  ApplicationPipelineResponse,
  PipelineOfferedApplication,
  PipelineScheduledInterview,
} from "@/types/application-pipeline";

interface InterviewRow {
  id: string;
  application_id: string;
  caller_id: string | null;
  scheduled_at: string;
  timezone: string;
  duration_minutes: number | null;
  meeting_link: string | null;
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
  resume_file_name: string | null;
  resume_label: string | null;
  offered_at: string | null;
  updated_at: string;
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

interface OfferedApplicationRow {
  id: string;
  job_id: string;
  offered_at: string | null;
  updated_at: string;
  resume_file_name: string | null;
  resume_label: string | null;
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

import { mapApplicationResume } from "@/lib/applications/resume";

function matchesTeam(
  bidder: { team_id: string | null } | null,
  teamId: string | null,
) {
  if (!teamId) return true;
  return bidder?.team_id === teamId;
}

function mapScheduledInterview(row: InterviewRow): PipelineScheduledInterview | null {
  const application = unwrapRelation(row.application);
  if (!application) return null;

  const bidder = unwrapRelation(application.profiles);
  const profile = unwrapRelation(application.candidate_profiles);
  const job = unwrapRelation(application.jobs);
  const caller = unwrapRelation(row.profiles);

  if (!bidder || !profile || !job) return null;

  return {
    interviewId: row.id,
    applicationId: row.application_id,
    scheduledAt: row.scheduled_at,
    timezone: row.timezone,
    durationMinutes: row.duration_minutes ?? 60,
    callerId: row.caller_id,
    callerName: caller
      ? fullName(caller.first_name, caller.last_name)
      : row.caller_id
        ? "Assigned caller"
        : "Unassigned",
    bidderId: application.bidder_id,
    jobId: application.job_id,
    jobTitle: job.title,
    company: job.company,
    jobUrl: job.url,
    profileName: profile.display_name,
    bidderName: fullName(bidder.first_name, bidder.last_name),
    resumeUsed: mapApplicationResume({
      id: application.id,
      resume_file_name: application.resume_file_name,
      resume_label: application.resume_label,
      resume_storage_path: null,
      job_description_snapshot: null,
    }),
    meetingLink: row.meeting_link ?? undefined,
    recruiterName: row.recruiter_name ?? undefined,
  };
}

function mapOfferedApplication(row: OfferedApplicationRow): PipelineOfferedApplication | null {
  const bidder = unwrapRelation(row.profiles);
  const profile = unwrapRelation(row.candidate_profiles);
  const job = unwrapRelation(row.jobs);

  if (!bidder || !profile || !job) return null;

  return {
    applicationId: row.id,
    jobId: row.job_id,
    jobTitle: job.title,
    company: job.company,
    jobUrl: job.url,
    profileName: profile.display_name,
    bidderName: fullName(bidder.first_name, bidder.last_name),
    resumeUsed: mapApplicationResume({
      id: row.id,
      resume_file_name: row.resume_file_name,
      resume_label: row.resume_label,
      resume_storage_path: null,
      job_description_snapshot: null,
    }),
    offeredAt: row.offered_at ?? row.updated_at,
  };
}

export async function getApplicationPipeline(
  supabase: SupabaseClient,
  teamId: string | null,
): Promise<ApplicationPipelineResponse> {
  const [interviewsResult, offersResult] = await Promise.all([
    supabase
      .from("interviews")
      .select(
        `
        id,
        application_id,
        caller_id,
        scheduled_at,
        timezone,
        duration_minutes,
        meeting_link,
        recruiter_name,
        profiles!interviews_caller_id_fkey (
          first_name,
          last_name
        ),
        application:applications!inner (
          id,
          job_id,
          resume_file_name,
          resume_label,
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
      .eq("status", "scheduled")
      .order("scheduled_at"),
    supabase
      .from("applications")
      .select(
        `
        id,
        job_id,
        offered_at,
        updated_at,
        resume_file_name,
        resume_label,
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
      `,
      )
      .eq("status", ApplicationStatus.WON)
      .order("offered_at", { ascending: false }),
  ]);

  if (interviewsResult.error) throw new ApiError(500, interviewsResult.error.message);
  if (offersResult.error) throw new ApiError(500, offersResult.error.message);

  const scheduledInterviews = (interviewsResult.data ?? [])
    .map((row) => {
      const interview = mapScheduledInterview(row as InterviewRow);
      if (!interview) return null;
      const app = unwrapRelation((row as InterviewRow).application);
      const bidder = unwrapRelation(app?.profiles ?? null);
      if (!matchesTeam(bidder, teamId)) return null;
      return interview;
    })
    .filter((row): row is PipelineScheduledInterview => row !== null);

  const offeredApplications = (offersResult.data ?? [])
    .map((row) => {
      const offered = mapOfferedApplication(row as OfferedApplicationRow);
      if (!offered) return null;
      const bidder = unwrapRelation((row as OfferedApplicationRow).profiles);
      if (!matchesTeam(bidder, teamId)) return null;
      return offered;
    })
    .filter((row): row is PipelineOfferedApplication => row !== null);

  return {
    scheduledInterviews,
    offeredApplications,
  };
}
