import { NextRequest } from "next/server";
import { canApplyForJobs } from "@/lib/auth/scope";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import { requireSession } from "@/server/auth/require-session";
import { getBidderJobApplyContext } from "@/server/jobs/service";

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

    if (!canApplyForJobs(user.role)) {
      throw new ApiError(403, "Forbidden");
    }

    const applyContext = await getBidderJobApplyContext(
      supabase,
      user.id,
      user.role,
      jobId,
      profileId,
    );

    return jsonData(applyContext);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
