import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/server/http/errors";
import { applicatorHasProfileAccess } from "@/server/profiles/bidder-assigned";
import type { UserRole } from "@/types";
import type {
  ApplicationCaptureListItem,
  ApplicationCaptureRecord,
  ApplicationCaptureType,
} from "@/types/application-captures";

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
]);

function extensionForMime(mimeType: string): string {
  switch (mimeType) {
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    case "application/pdf":
      return "pdf";
    default:
      return "png";
  }
}

async function getUserOrganizationId(
  supabase: SupabaseClient,
  userId: string,
): Promise<string> {
  const { data, error } = await supabase
    .from("profiles")
    .select("organization_id")
    .eq("id", userId)
    .single();

  if (error || !data?.organization_id) {
    throw new ApiError(500, "Could not resolve organization");
  }

  return data.organization_id;
}

function mapCaptureRow(row: {
  id: string;
  job_id: string;
  candidate_profile_id: string;
  application_id: string | null;
  page_url: string;
  page_title: string | null;
  capture_type: string;
  file_name: string;
  mime_type: string;
  captured_at: string;
  created_at: string;
}): ApplicationCaptureRecord {
  return {
    id: row.id,
    jobId: row.job_id,
    candidateProfileId: row.candidate_profile_id,
    applicationId: row.application_id,
    pageUrl: row.page_url,
    pageTitle: row.page_title,
    captureType: row.capture_type as ApplicationCaptureType,
    fileName: row.file_name,
    mimeType: row.mime_type,
    capturedAt: row.captured_at,
    createdAt: row.created_at,
  };
}

export async function createApplicationCapture(
  supabase: SupabaseClient,
  userId: string,
  userRole: UserRole,
  input: {
    jobId: string;
    profileId: string;
    pageUrl: string;
    pageTitle?: string | null;
    captureType?: ApplicationCaptureType;
    file: Blob;
    fileName?: string;
    mimeType: string;
  },
): Promise<ApplicationCaptureRecord> {
  if (!ALLOWED_MIME_TYPES.has(input.mimeType)) {
    throw new ApiError(400, "Unsupported file type");
  }

  if (input.file.size > 10 * 1024 * 1024) {
    throw new ApiError(400, "File exceeds 10 MB limit");
  }

  const assigned = await applicatorHasProfileAccess(
    supabase,
    userId,
    userRole,
    input.profileId,
  );
  if (!assigned) {
    throw new ApiError(403, "Profile not assigned to you");
  }

  const organizationId = await getUserOrganizationId(supabase, userId);
  const captureType = input.captureType ?? "pre_submit";
  const ext = extensionForMime(input.mimeType);
  const captureId = crypto.randomUUID();
  const storagePath = `${organizationId}/captures/${userId}/${captureId}.${ext}`;
  const fileName = input.fileName?.trim() || `capture-${captureId}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("application-proofs")
    .upload(storagePath, input.file, {
      contentType: input.mimeType,
      upsert: false,
    });

  if (uploadError) {
    throw new ApiError(500, uploadError.message);
  }

  const { data: existingApp } = await supabase
    .from("applications")
    .select("id")
    .eq("job_id", input.jobId)
    .eq("candidate_profile_id", input.profileId)
    .eq("bidder_id", userId)
    .maybeSingle();

  const { data: row, error: insertError } = await supabase
    .from("application_captures")
    .insert({
      id: captureId,
      organization_id: organizationId,
      job_id: input.jobId,
      candidate_profile_id: input.profileId,
      bidder_id: userId,
      application_id: existingApp?.id ?? null,
      page_url: input.pageUrl,
      page_title: input.pageTitle ?? null,
      capture_type: captureType,
      storage_path: storagePath,
      file_name: fileName,
      mime_type: input.mimeType,
    })
    .select(
      "id, job_id, candidate_profile_id, application_id, page_url, page_title, capture_type, file_name, mime_type, captured_at, created_at",
    )
    .single();

  if (insertError || !row) {
    await supabase.storage.from("application-proofs").remove([storagePath]);
    throw new ApiError(500, insertError?.message ?? "Could not save capture");
  }

  return mapCaptureRow(row);
}

type CaptureListRow = {
  id: string;
  job_id: string;
  candidate_profile_id: string;
  application_id: string | null;
  page_url: string;
  page_title: string | null;
  capture_type: string;
  file_name: string;
  mime_type: string;
  captured_at: string;
  created_at: string;
  jobs: { title: string; company: string } | { title: string; company: string }[] | null;
  candidate_profiles:
    | { display_name: string }
    | { display_name: string }[]
    | null;
  profiles?:
    | { first_name: string; last_name: string }
    | { first_name: string; last_name: string }[]
    | null;
};

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function mapCaptureListRow(row: CaptureListRow): ApplicationCaptureListItem {
  const job = firstRelation(row.jobs);
  const profile = firstRelation(row.candidate_profiles);
  const bidder = firstRelation(row.profiles);
  const base = mapCaptureRow(row);

  return {
    ...base,
    jobTitle: job?.title ?? "Job",
    company: job?.company ?? "",
    profileName: profile?.display_name ?? "Profile",
    bidderName: bidder ? `${bidder.first_name} ${bidder.last_name}`.trim() : undefined,
  };
}

export async function listApplicationCaptures(
  supabase: SupabaseClient,
  options?: { jobId?: string; profileId?: string; limit?: number },
): Promise<ApplicationCaptureListItem[]> {
  let query = supabase
    .from("application_captures")
    .select(
      `
      id,
      job_id,
      candidate_profile_id,
      application_id,
      page_url,
      page_title,
      capture_type,
      file_name,
      mime_type,
      captured_at,
      created_at,
      jobs ( title, company ),
      candidate_profiles ( display_name ),
      profiles!application_captures_bidder_id_fkey ( first_name, last_name )
    `,
    )
    .order("captured_at", { ascending: false })
    .limit(options?.limit ?? 500);

  if (options?.jobId) {
    query = query.eq("job_id", options.jobId);
  }
  if (options?.profileId) {
    query = query.eq("candidate_profile_id", options.profileId);
  }

  const { data, error } = await query;

  if (error) {
    throw new ApiError(500, error.message);
  }

  return (data as CaptureListRow[]).map(mapCaptureListRow);
}

export async function getApplicationCaptureFileUrl(
  supabase: SupabaseClient,
  captureId: string,
): Promise<{ signedUrl: string; mimeType: string; fileName: string }> {
  const { data: row, error } = await supabase
    .from("application_captures")
    .select("storage_path, mime_type, file_name")
    .eq("id", captureId)
    .maybeSingle();

  if (error) {
    throw new ApiError(500, error.message);
  }
  if (!row) {
    throw new ApiError(404, "Capture not found");
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("application-proofs")
    .createSignedUrl(row.storage_path, 60 * 60);

  if (signError || !signed?.signedUrl) {
    throw new ApiError(500, signError?.message ?? "Could not load capture file");
  }

  return {
    signedUrl: signed.signedUrl,
    mimeType: row.mime_type,
    fileName: row.file_name,
  };
}
