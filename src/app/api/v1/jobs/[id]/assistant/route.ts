import { NextRequest } from "next/server";
import { canApplyForJobs } from "@/lib/auth/scope";
import { createServiceClient } from "@/lib/supabase/server";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import { requireSession } from "@/server/auth/require-session";
import { applicatorHasProfileAccess } from "@/server/profiles/bidder-assigned";
import {
  answerJobDescriptionQuestion,
  type JobAssistantMessage,
} from "@/server/resumes/job-assistant";
import { loadResumeGenerationProfile } from "@/server/resumes/load-profile";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const maxDuration = 90;

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireSession();
    const { id: jobId } = await context.params;

    if (!canApplyForJobs(user.role)) {
      throw new ApiError(403, "Forbidden");
    }

    const body = (await request.json()) as {
      profileId?: string;
      jobDescription?: string;
      question?: string;
      messages?: JobAssistantMessage[];
    };

    if (!body.profileId?.trim()) {
      throw new ApiError(400, "profileId is required");
    }
    if (!body.jobDescription?.trim()) {
      throw new ApiError(400, "jobDescription is required");
    }
    if (!body.question?.trim()) {
      throw new ApiError(400, "question is required");
    }

    const service = createServiceClient();

    const assigned = await applicatorHasProfileAccess(
      service,
      user.id,
      user.role,
      body.profileId.trim(),
    );
    if (!assigned) {
      throw new ApiError(403, "Profile not assigned to you");
    }

    const profile = await loadResumeGenerationProfile(
      service,
      user,
      body.profileId.trim(),
    );

    const answer = await answerJobDescriptionQuestion(
      body.jobDescription,
      profile,
      body.question,
      body.messages ?? [],
    );

    return jsonData({ answer });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
