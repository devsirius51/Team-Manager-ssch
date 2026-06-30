import type { SupabaseClient } from "@supabase/supabase-js";
import { ApplicationStatus } from "@/types";
import type { TeamApplicationRow } from "@/types/team-applications";
import { mapApplicationResume } from "@/lib/applications/resume";

type ApplicationQueryRow = {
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
  candidate_profiles: { display_name: string } | { display_name: string }[] | null;
  profiles: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
};

function unwrapRelation<T>(value: T | T[] | null): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function mapStatus(status: string): ApplicationStatus {
  return Object.values(ApplicationStatus).includes(status as ApplicationStatus)
    ? (status as ApplicationStatus)
    : ApplicationStatus.SUBMITTED;
}

export async function listBidderApplications(
  supabase: SupabaseClient,
  bidderId: string,
): Promise<TeamApplicationRow[]> {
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
      jobs!inner ( title, company, url ),
      candidate_profiles!inner ( display_name ),
      profiles!applications_bidder_id_fkey ( first_name, last_name )
    `,
    )
    .eq("bidder_id", bidderId)
    .order("updated_at", { ascending: false });

  if (error) throw error;

  return (data as ApplicationQueryRow[]).map((row) => {
    const job = unwrapRelation(row.jobs);
    const profile = unwrapRelation(row.candidate_profiles);
    const bidder = unwrapRelation(row.profiles);

    return {
      id: row.id,
      jobId: row.job_id,
      jobUrl: job?.url ?? "",
      profileId: row.candidate_profile_id,
      bidderId: row.bidder_id,
      bidderName: bidder ? `${bidder.first_name} ${bidder.last_name}`.trim() : "",
      status: mapStatus(row.status),
      jobTitle: job?.title ?? "",
      company: job?.company ?? "",
      profileName: profile?.display_name ?? "",
      resumeUsed: mapApplicationResume(row),
      submittedAt: row.submitted_at ?? row.updated_at,
      updatedAt: row.updated_at,
      offeredAt: row.offered_at ?? undefined,
    };
  });
}
