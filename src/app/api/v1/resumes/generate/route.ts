import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/auth/require-session";
import { generateTailoredResume } from "@/server/resumes/generate";
import { loadResumeGenerationProfile } from "@/server/resumes/load-profile";
import { upsertDraftApplicationJd } from "@/server/applications/apply-package";
import { refreshJobMetadataFromDescription } from "@/server/jobs/refresh-job-metadata";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import type { GenerateResumeInput } from "@/types/resume-generation";
import { canApplyForJobs } from "@/lib/auth/scope";

export const maxDuration = 120;

export async function POST(request: NextRequest) {
  try {
    const { user } = await requireSession();

    if (!canApplyForJobs(user.role)) {
      throw new ApiError(403, "Forbidden");
    }

    const body = (await request.json()) as GenerateResumeInput;

    if (!body.profileId?.trim()) {
      throw new ApiError(400, "profileId is required");
    }
    if (!body.jobDescription?.trim()) {
      throw new ApiError(400, "jobDescription is required");
    }

    const service = createServiceClient();
    const profile = await loadResumeGenerationProfile(
      service,
      user,
      body.profileId.trim(),
    );

    let jobRow:
      | { organization_id: string; title: string; company: string }
      | undefined;

    if (body.jobId?.trim()) {
      const { data: job, error: jobError } = await service
        .from("jobs")
        .select("organization_id, title, company")
        .eq("id", body.jobId.trim())
        .single();

      if (jobError || !job?.organization_id) {
        throw new ApiError(404, "Job not found");
      }

      jobRow = job;
    }

    const result = await generateTailoredResume(profile, body.jobDescription, {
      profileId: body.profileId.trim(),
      jobId: body.jobId?.trim(),
    });

    if (body.jobId?.trim() && jobRow) {
      await upsertDraftApplicationJd(service, {
        organizationId: jobRow.organization_id,
        jobId: body.jobId.trim(),
        candidateProfileId: body.profileId.trim(),
        bidderId: user.id,
        jobDescriptionSnapshot: body.jobDescription,
      });
      await refreshJobMetadataFromDescription(
        service,
        body.jobId.trim(),
        body.jobDescription,
      );
    }

    return jsonData({ result });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
