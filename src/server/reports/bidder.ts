import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveBidderReportBounds } from "@/lib/reports/bidder-date-range";
import {
  buildChartBucketDefs,
  formatShortUtcDate,
  inTimeRange,
  pickChartGranularity,
} from "@/lib/reports/chart-buckets";
import { ApiError } from "@/server/http/errors";
import { bidderHasProfileAssignment } from "@/server/jobs/service";
import { ApplicationStatus } from "@/types";
import type {
  BidderProfileReport,
  BidderReportDateRange,
  BidderReportInterviewRow,
  BidderReportJobRow,
} from "@/types/reports";

interface JobRelation {
  id: string;
  title: string;
  company: string;
  url: string;
  description: string | null;
  tech_stack: string[] | null;
}

interface ApplicationRow {
  id: string;
  status: string;
  submitted_at: string | null;
  updated_at: string;
  offered_at: string | null;
  jobs: JobRelation | JobRelation[] | null;
}

interface InterviewRow {
  id: string;
  application_id: string;
  scheduled_at: string;
}

function unwrapRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function applicationSubmittedAt(app: ApplicationRow): string {
  return app.submitted_at ?? app.updated_at;
}

function offeredAt(app: ApplicationRow): string | null {
  if (app.status !== ApplicationStatus.WON) return null;
  return app.offered_at ?? app.updated_at ?? app.submitted_at;
}

function toJobRow(
  appId: string,
  job: JobRelation,
  occurredAt: string,
): BidderReportJobRow {
  return {
    id: appId,
    jobTitle: job.title,
    company: job.company,
    jobUrl: job.url,
    description: job.description ?? "",
    techStack: job.tech_stack ?? [],
    occurredAt,
  };
}

function sortByOccurredAt<T extends { occurredAt: string }>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
  );
}

export async function getBidderProfileReport(
  supabase: SupabaseClient,
  bidderId: string,
  profileId: string,
  range: BidderReportDateRange,
  customFrom?: string,
  customTo?: string,
): Promise<BidderProfileReport> {
  const assigned = await bidderHasProfileAssignment(supabase, bidderId, profileId);
  if (!assigned) {
    throw new ApiError(403, "Profile not assigned to you");
  }

  const { data: profileRow, error: profileError } = await supabase
    .from("candidate_profiles")
    .select("display_name")
    .eq("id", profileId)
    .single();

  if (profileError || !profileRow) {
    throw new ApiError(404, "Profile not found");
  }

  const { start, end, label, periodStart, periodEnd } = resolveBidderReportBounds(
    range,
    customFrom,
    customTo,
  );

  const { data: applications, error: appsError } = await supabase
    .from("applications")
    .select(
      `
      id,
      status,
      submitted_at,
      updated_at,
      offered_at,
      jobs!inner (
        id,
        title,
        company,
        url,
        description,
        tech_stack
      )
    `,
    )
    .eq("bidder_id", bidderId)
    .eq("candidate_profile_id", profileId)
    .neq("status", ApplicationStatus.DRAFT);

  if (appsError) throw new ApiError(500, appsError.message);

  const appRows = (applications ?? []) as ApplicationRow[];
  const appIds = appRows.map((row) => row.id);

  const { data: interviews, error: interviewsError } =
    appIds.length > 0
      ? await supabase
          .from("interviews")
          .select("id, application_id, scheduled_at")
          .in("application_id", appIds)
      : { data: [], error: null };

  if (interviewsError) throw new ApiError(500, interviewsError.message);

  const appById = new Map(appRows.map((row) => [row.id, row]));

  const appliedInRange = appRows.filter((app) =>
    inTimeRange(applicationSubmittedAt(app), start, end),
  );

  const appliedJobs = sortByOccurredAt(
    appliedInRange
      .map((app) => {
        const job = unwrapRelation(app.jobs);
        if (!job) return null;
        return toJobRow(app.id, job, applicationSubmittedAt(app));
      })
      .filter((row): row is BidderReportJobRow => row !== null),
  );

  const interviewsInRange = ((interviews ?? []) as InterviewRow[]).filter((row) =>
    inTimeRange(row.scheduled_at, start, end),
  );

  const interviewsScheduled = sortByOccurredAt(
    interviewsInRange
      .map((interview) => {
        const app = appById.get(interview.application_id);
        const job = app ? unwrapRelation(app.jobs) : null;
        if (!app || !job) return null;
        const row: BidderReportInterviewRow = {
          ...toJobRow(app.id, job, interview.scheduled_at),
          scheduledAt: interview.scheduled_at,
        };
        return row;
      })
      .filter((row): row is BidderReportInterviewRow => row !== null),
  );

  const offeredInRange = appRows.filter((app) => {
    const at = offeredAt(app);
    return at ? inTimeRange(at, start, end) : false;
  });

  const offeredJobs = sortByOccurredAt(
    offeredInRange
      .map((app) => {
        const job = unwrapRelation(app.jobs);
        const at = offeredAt(app);
        if (!job || !at) return null;
        return toJobRow(app.id, job, at);
      })
      .filter((row): row is BidderReportJobRow => row !== null),
  );

  const granularity = pickChartGranularity(start, end);
  const bucketDefs = buildChartBucketDefs(start, end, granularity);

  const chart = bucketDefs.map((bucket) => {
    const appliedCount = appRows.filter((app) =>
      inTimeRange(applicationSubmittedAt(app), bucket.start, bucket.end),
    ).length;

    const interviewCount = ((interviews ?? []) as InterviewRow[]).filter((row) =>
      inTimeRange(row.scheduled_at, bucket.start, bucket.end),
    ).length;

    const offeredCount = appRows.filter((app) => {
      const at = offeredAt(app);
      return at ? inTimeRange(at, bucket.start, bucket.end) : false;
    }).length;

    return {
      key: bucket.key,
      label: bucket.label,
      dateLabel: `${formatShortUtcDate(bucket.start)} – ${formatShortUtcDate(bucket.end)}`,
      appliedJobs: appliedCount,
      interviewsScheduled: interviewCount,
      offeredJobs: offeredCount,
    };
  });

  return {
    profileId,
    profileName: profileRow.display_name,
    periodLabel: label,
    periodStart,
    periodEnd,
    chartGranularity: granularity,
    counts: {
      appliedJobs: appliedJobs.length,
      interviewsScheduled: interviewsScheduled.length,
      offeredJobs: offeredJobs.length,
    },
    chart,
    appliedJobs,
    interviewsScheduled,
    offeredJobs,
  };
}
