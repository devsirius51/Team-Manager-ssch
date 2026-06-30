import type { SupabaseClient } from "@supabase/supabase-js";
import { isManagerLike } from "@/lib/auth/scope";
import { zonedLocalDateTimeToUtcIso } from "@/lib/timezones/zoned-datetime";
import { ApiError } from "@/server/http/errors";
import { ApplicationStatus, User, UserRole } from "@/types";
import type {
  CreateScheduledInterviewInput,
  ScheduledInterviewRecord,
} from "@/types/scheduled-interviews";

const TERMINAL_STATUSES = new Set<ApplicationStatus>([
  ApplicationStatus.WON,
  ApplicationStatus.LOST,
  ApplicationStatus.WITHDRAWN,
]);

type ApplicationRow = {
  id: string;
  organization_id: string;
  bidder_id: string;
  status: string;
  jobs:
    | { title: string; company: string }
    | { title: string; company: string }[]
    | null;
  candidate_profiles:
    | { display_name: string }
    | { display_name: string }[]
    | null;
  profiles:
    | { first_name: string; last_name: string }
    | { first_name: string; last_name: string }[]
    | null;
};

function unwrapRelation<T>(value: T | T[] | null): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function mapApplicationStatus(status: string): ApplicationStatus {
  return Object.values(ApplicationStatus).includes(status as ApplicationStatus)
    ? (status as ApplicationStatus)
    : ApplicationStatus.SUBMITTED;
}

async function loadApplication(
  supabase: SupabaseClient,
  applicationId: string,
): Promise<ApplicationRow | null> {
  const { data, error } = await supabase
    .from("applications")
    .select(
      `
      id,
      organization_id,
      bidder_id,
      status,
      jobs!inner ( title, company ),
      candidate_profiles!inner ( display_name ),
      profiles!applications_bidder_id_fkey ( first_name, last_name )
    `,
    )
    .eq("id", applicationId)
    .maybeSingle();

  if (error) throw error;
  return data as ApplicationRow | null;
}

function assertCanSchedule(actor: User, application: ApplicationRow) {
  if (isManagerLike(actor.role)) return;
  if (actor.role === UserRole.BIDDER && application.bidder_id === actor.id) return;
  throw new ApiError(403, "Forbidden");
}

async function assertCallerInOrg(
  supabase: SupabaseClient,
  organizationId: string,
  callerId: string,
) {
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", callerId)
    .eq("organization_id", organizationId)
    .eq("role", UserRole.CALLER)
    .eq("status", "active")
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new ApiError(400, "Caller not found");
  }
}

export async function createScheduledInterview(
  supabase: SupabaseClient,
  actor: User,
  input: CreateScheduledInterviewInput,
): Promise<ScheduledInterviewRecord> {
  if (!input.applicationId?.trim()) {
    throw new ApiError(400, "applicationId is required");
  }
  if (!input.scheduledAtLocal?.trim()) {
    throw new ApiError(400, "Scheduled date and time are required");
  }
  if (!input.timezone?.trim()) {
    throw new ApiError(400, "Timezone is required");
  }

  const application = await loadApplication(supabase, input.applicationId);
  if (!application) {
    throw new ApiError(404, "Application not found");
  }

  assertCanSchedule(actor, application);

  const status = mapApplicationStatus(application.status);
  if (TERMINAL_STATUSES.has(status)) {
    throw new ApiError(409, "Cannot schedule an interview for a closed application");
  }

  let scheduledAt: string;
  try {
    scheduledAt = zonedLocalDateTimeToUtcIso(
      input.scheduledAtLocal,
      input.timezone.trim(),
    );
  } catch {
    throw new ApiError(400, "Invalid scheduled date or time");
  }

  if (Number.isNaN(Date.parse(scheduledAt))) {
    throw new ApiError(400, "Invalid scheduled date or time");
  }

  const durationMinutes =
    input.durationMinutes != null && input.durationMinutes > 0
      ? Math.round(input.durationMinutes)
      : 60;

  if (input.callerId) {
    if (!isManagerLike(actor.role)) {
      throw new ApiError(403, "Only managers can assign a caller when scheduling");
    }
    await assertCallerInOrg(supabase, application.organization_id, input.callerId);
  }

  const { data: interview, error: interviewError } = await supabase
    .from("interviews")
    .insert({
      organization_id: application.organization_id,
      application_id: application.id,
      caller_id: input.callerId ?? null,
      status: "scheduled",
      outcome: "pending",
      scheduled_at: scheduledAt,
      timezone: input.timezone.trim(),
      duration_minutes: durationMinutes,
      recruiter_name: input.recruiterName?.trim() || null,
      recruiter_email: input.recruiterEmail?.trim() || null,
      meeting_link: input.meetingLink?.trim() || null,
    })
    .select(
      "id, application_id, scheduled_at, timezone, duration_minutes, recruiter_name, recruiter_email, meeting_link, caller_id",
    )
    .single();

  if (interviewError || !interview) {
    throw new ApiError(500, interviewError?.message ?? "Failed to create interview");
  }

  const previousStatus = application.status;
  const { error: updateError } = await supabase
    .from("applications")
    .update({ status: ApplicationStatus.INTERVIEW_SCHEDULED })
    .eq("id", application.id);

  if (updateError) {
    await supabase.from("interviews").delete().eq("id", interview.id);
    throw new ApiError(500, updateError.message);
  }

  await supabase.from("application_status_history").insert({
    application_id: application.id,
    from_status: previousStatus,
    to_status: ApplicationStatus.INTERVIEW_SCHEDULED,
    changed_by_id: actor.id,
    note: "Interview scheduled manually",
  });

  const job = unwrapRelation(application.jobs);
  const profile = unwrapRelation(application.candidate_profiles);
  const bidder = unwrapRelation(application.profiles);

  return {
    id: interview.id,
    applicationId: interview.application_id,
    scheduledAt: interview.scheduled_at,
    timezone: interview.timezone,
    durationMinutes: interview.duration_minutes,
    recruiterName: interview.recruiter_name,
    recruiterEmail: interview.recruiter_email,
    meetingLink: interview.meeting_link,
    callerId: interview.caller_id,
    jobTitle: job?.title ?? "Job",
    company: job?.company ?? "",
    profileName: profile?.display_name ?? "Profile",
    bidderName: bidder ? `${bidder.first_name} ${bidder.last_name}`.trim() : "Bidder",
  };
}
