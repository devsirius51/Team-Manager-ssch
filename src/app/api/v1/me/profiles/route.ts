import { NextRequest } from "next/server";
import { canApplyForJobs } from "@/lib/auth/scope";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import { requireSession } from "@/server/auth/require-session";
import { listApplicatorProfiles } from "@/server/profiles/bidder-assigned";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();

    if (!canApplyForJobs(user.role)) {
      throw new ApiError(403, "Forbidden");
    }

    const profiles = await listApplicatorProfiles(supabase, user.id, user.role);
    return jsonData(profiles);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
