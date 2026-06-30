import { NextRequest } from "next/server";
import { canApplyForJobs, isManagerLike } from "@/lib/auth/scope";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import { requireSession } from "@/server/auth/require-session";
import { getJobApplyPackage } from "@/server/applications/apply-package";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { supabase, user } = await requireSession();
    const { id: jobId } = await context.params;
    const profileId = request.nextUrl.searchParams.get("profileId")?.trim();

    if (!profileId) {
      throw new ApiError(400, "profileId is required");
    }

    if (!canApplyForJobs(user.role) && !isManagerLike(user.role)) {
      throw new ApiError(403, "Forbidden");
    }

    const pkg = await getJobApplyPackage(supabase, user, jobId, profileId);
    return jsonData({ package: pkg });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
