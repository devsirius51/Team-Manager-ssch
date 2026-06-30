import { NextRequest } from "next/server";
import { canApplyForJobs } from "@/lib/auth/scope";
import { requireSession } from "@/server/auth/require-session";
import { listBidderApplications } from "@/server/applications/bidder-list";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();

    if (!canApplyForJobs(user.role)) {
      throw new ApiError(403, "Forbidden");
    }

    const applications = await listBidderApplications(supabase, user.id);
    return jsonData({ applications });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
