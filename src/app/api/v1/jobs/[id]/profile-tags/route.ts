import { NextRequest } from "next/server";
import { canApplyForJobs } from "@/lib/auth/scope";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import { requireSession } from "@/server/auth/require-session";
import { applicatorHasProfileAccess } from "@/server/profiles/bidder-assigned";
import { updateJobProfileTag } from "@/server/jobs/service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const maxDuration = 60;

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { supabase, user } = await requireSession();

    const { id } = await context.params;
    const body = (await request.json()) as {
      profileId?: string;
      applied?: boolean;
      skipReason?: string | null;
      applyStatus?: "not_explored" | "applied" | "could_not_apply";
      failureReason?: string | null;
      applyPackage?: {
        jobDescription: string;
        downloadId?: string;
        resumePdfBase64?: string;
        resumeFileName: string;
        resumeLabel: string;
      };
    };

    if (!body.profileId) {
      throw new ApiError(400, "profileId is required");
    }

    if (!canApplyForJobs(user.role)) {
      throw new ApiError(403, "Only assigned team members can update profile tags");
    }

    const assigned = await applicatorHasProfileAccess(
      supabase,
      user.id,
      user.role,
      body.profileId,
    );
    if (!assigned) {
      throw new ApiError(403, "Profile not assigned to you");
    }

    await updateJobProfileTag(supabase, id, body.profileId, user.id, {
      applied: body.applied,
      skipReason: body.skipReason,
      applyStatus: body.applyStatus,
      failureReason: body.failureReason,
      applyPackage: body.applyPackage,
    });

    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
