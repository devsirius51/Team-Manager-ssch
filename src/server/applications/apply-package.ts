import type { SupabaseClient } from "@supabase/supabase-js";
import { isManagerLike } from "@/lib/auth/scope";
import { ApiError } from "@/server/http/errors";
import { getResumeDownload } from "@/server/resumes/download-cache";
import { ApplicationStatus, User, UserRole } from "@/types";

const PDF_MIME = "application/pdf";

export interface ApplicationApplyPackageInput {
  organizationId: string;
  jobId: string;
  candidateProfileId: string;
  bidderId: string;
  jobDescriptionSnapshot: string;
  downloadId?: string;
  /** Client-held PDF from generation — used when server download cache expired */
  resumePdfBase64?: string;
  resumeFileName: string;
  resumeLabel: string;
}

function resolveResumePdfBuffer(params: {
  downloadId?: string;
  resumePdfBase64?: string;
}): Buffer {
  const base64 = params.resumePdfBase64?.trim();
  if (base64) {
    const buffer = Buffer.from(base64, "base64");
    if (buffer.length === 0) {
      throw new ApiError(400, "Invalid resume data — generate the resume again");
    }
    return buffer;
  }

  if (params.downloadId) {
    const cached = getResumeDownload(params.downloadId);
    if (cached) return cached.buffer;
  }

  throw new ApiError(
    400,
    "Resume download expired — generate the resume again before applying",
  );
}

/** Save bidder-pasted JD on a draft application while preparing in the job pool. */
export async function upsertDraftApplicationJd(
  supabase: SupabaseClient,
  params: {
    organizationId: string;
    jobId: string;
    candidateProfileId: string;
    bidderId: string;
    jobDescriptionSnapshot: string;
  },
): Promise<string> {
  const trimmed = params.jobDescriptionSnapshot.trim();
  if (!trimmed) {
    throw new ApiError(400, "Job description is required");
  }

  const { data: existing, error: fetchError } = await supabase
    .from("applications")
    .select("id, status")
    .eq("organization_id", params.organizationId)
    .eq("job_id", params.jobId)
    .eq("candidate_profile_id", params.candidateProfileId)
    .maybeSingle();

  if (fetchError) throw new ApiError(500, fetchError.message);

  if (
    existing &&
    existing.status !== ApplicationStatus.DRAFT &&
    existing.status !== ApplicationStatus.WITHDRAWN
  ) {
    const { error } = await supabase
      .from("applications")
      .update({ job_description_snapshot: trimmed })
      .eq("id", existing.id);

    if (error) throw new ApiError(500, error.message);
    return existing.id;
  }

  const payload = {
    organization_id: params.organizationId,
    job_id: params.jobId,
    candidate_profile_id: params.candidateProfileId,
    bidder_id: params.bidderId,
    status: ApplicationStatus.DRAFT,
    job_description_snapshot: trimmed,
  };

  if (existing) {
    const { data, error } = await supabase
      .from("applications")
      .update(payload)
      .eq("id", existing.id)
      .select("id")
      .single();

    if (error || !data) throw new ApiError(500, error?.message ?? "Could not save draft");
    return data.id;
  }

  const { data, error } = await supabase
    .from("applications")
    .insert(payload)
    .select("id")
    .single();

  if (error || !data) throw new ApiError(500, error?.message ?? "Could not save draft");
  return data.id;
}

/** Upload generated PDF and finalize application when bidder marks applied. */
export async function submitApplicationWithResume(
  supabase: SupabaseClient,
  params: ApplicationApplyPackageInput,
): Promise<void> {
  const trimmedJd = params.jobDescriptionSnapshot.trim();
  if (!trimmedJd) {
    throw new ApiError(400, "Job description is required to apply");
  }

  const cached = resolveResumePdfBuffer({
    downloadId: params.downloadId,
    resumePdfBase64: params.resumePdfBase64,
  });

  const now = new Date().toISOString();

  const { data: existing, error: fetchError } = await supabase
    .from("applications")
    .select("id, status, submitted_at, resume_storage_path")
    .eq("organization_id", params.organizationId)
    .eq("job_id", params.jobId)
    .eq("candidate_profile_id", params.candidateProfileId)
    .maybeSingle();

  if (fetchError) throw new ApiError(500, fetchError.message);

  const applicationId = existing?.id ?? crypto.randomUUID();
  const storagePath = `${params.organizationId}/applications/${applicationId}/${params.resumeFileName}`;

  const { error: uploadError } = await supabase.storage
    .from("resumes")
    .upload(storagePath, cached, {
      contentType: PDF_MIME,
      upsert: true,
    });

  if (uploadError) {
    throw new ApiError(500, uploadError.message);
  }

  const previousPath = existing?.resume_storage_path;
  if (previousPath && previousPath !== storagePath) {
    await supabase.storage.from("resumes").remove([previousPath]);
  }

  const payload = {
    id: applicationId,
    organization_id: params.organizationId,
    job_id: params.jobId,
    candidate_profile_id: params.candidateProfileId,
    bidder_id: params.bidderId,
    status: ApplicationStatus.SUBMITTED,
    job_description_snapshot: trimmedJd,
    resume_storage_path: storagePath,
    resume_file_name: params.resumeFileName,
    resume_label: params.resumeLabel,
    submitted_at:
      existing?.submitted_at && existing.status !== ApplicationStatus.DRAFT
        ? existing.submitted_at
        : now,
  };

  const { error } = await supabase.from("applications").upsert(payload, {
    onConflict: "organization_id,job_id,candidate_profile_id",
  });

  if (error) {
    await supabase.storage.from("resumes").remove([storagePath]);
    throw new ApiError(500, error.message);
  }
}

export async function getApplicationResumeSignedUrl(
  supabase: SupabaseClient,
  applicationId: string,
): Promise<string> {
  const { data: row, error } = await supabase
    .from("applications")
    .select("resume_storage_path, resume_file_name")
    .eq("id", applicationId)
    .maybeSingle();

  if (error) throw new ApiError(500, error.message);
  if (!row?.resume_storage_path) {
    throw new ApiError(404, "No resume stored for this application");
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("resumes")
    .createSignedUrl(row.resume_storage_path, 60 * 10);

  if (signError || !signed?.signedUrl) {
    throw new ApiError(500, signError?.message ?? "Could not create download URL");
  }

  return signed.signedUrl;
}

export interface JobApplyPackageView {
  applicationId: string;
  jobTitle: string;
  company: string;
  jobUrl: string;
  jobDescription: string;
  resumeFileName: string | null;
  resumeLabel: string | null;
  hasResume: boolean;
  hasJobDescription: boolean;
  jobAddedAt: string;
  appliedAt: string | null;
  bidderId: string;
  bidderName: string;
}

async function assertCanViewApplication(
  supabase: SupabaseClient,
  user: Pick<User, "id" | "role">,
  application: { bidder_id: string; organization_id: string },
) {
  if (user.role === UserRole.BIDDER) {
    if (application.bidder_id !== user.id) {
      throw new ApiError(403, "Forbidden");
    }
    return;
  }

  if (isManagerLike(user.role)) {
    const { data: actor, error } = await supabase
      .from("profiles")
      .select("organization_id")
      .eq("id", user.id)
      .single();

    if (error || actor?.organization_id !== application.organization_id) {
      throw new ApiError(403, "Forbidden");
    }
    return;
  }

  throw new ApiError(403, "Forbidden");
}

/** Resume + JD saved when bidder marked applied from the job pool. */
export async function getJobApplyPackage(
  supabase: SupabaseClient,
  user: Pick<User, "id" | "role">,
  jobId: string,
  profileId: string,
): Promise<JobApplyPackageView> {
  const { data, error } = await supabase
    .from("applications")
    .select(
      `
      id,
      bidder_id,
      organization_id,
      submitted_at,
      updated_at,
      job_description_snapshot,
      resume_file_name,
      resume_label,
      resume_storage_path,
      jobs!inner (
        title,
        company,
        url,
        created_at
      ),
      profiles!applications_bidder_id_fkey (
        first_name,
        last_name
      )
    `,
    )
    .eq("job_id", jobId)
    .eq("candidate_profile_id", profileId)
    .maybeSingle();

  if (error) throw new ApiError(500, error.message);
  if (!data) {
    throw new ApiError(404, "No application package found for this job and profile");
  }

  await assertCanViewApplication(supabase, user, {
    bidder_id: data.bidder_id,
    organization_id: data.organization_id,
  });

  const jobRow = data.jobs;
  const job = (Array.isArray(jobRow) ? jobRow[0] : jobRow) as {
    title: string;
    company: string;
    url: string;
    created_at: string;
  };

  const bidderRow = data.profiles;
  const bidder = (Array.isArray(bidderRow) ? bidderRow[0] : bidderRow) as {
    first_name: string;
    last_name: string;
  } | null;

  const bidderName = bidder
    ? `${bidder.first_name} ${bidder.last_name}`.trim()
    : "Unknown bidder";

  return {
    applicationId: data.id,
    jobTitle: job.title,
    company: job.company,
    jobUrl: job.url,
    jobDescription: data.job_description_snapshot ?? "",
    resumeFileName: data.resume_file_name,
    resumeLabel: data.resume_label,
    hasResume: Boolean(data.resume_storage_path),
    hasJobDescription: Boolean(data.job_description_snapshot?.trim()),
    jobAddedAt: job.created_at,
    appliedAt: data.submitted_at ?? data.updated_at ?? null,
    bidderId: data.bidder_id,
    bidderName,
  };
}
