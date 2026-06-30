import { NextRequest } from "next/server";
import { canApplyForJobs } from "@/lib/auth/scope";
import { isReportingDateRange } from "@/lib/dashboard/date-range";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import { requireSession } from "@/server/auth/require-session";
import { getBidderProfileReport } from "@/server/reports/bidder";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();

    if (!canApplyForJobs(user.role)) {
      throw new ApiError(403, "Forbidden");
    }

    const params = request.nextUrl.searchParams;
    const rangeParam = params.get("range") ?? "last_6_months";
    if (!isReportingDateRange(rangeParam)) {
      throw new ApiError(400, "Invalid range");
    }

    const profileId = params.get("profileId");
    if (!profileId) {
      throw new ApiError(400, "profileId is required");
    }

    const result = await getBidderProfileReport(
      supabase,
      user.id,
      profileId,
      rangeParam,
      params.get("from") ?? undefined,
      params.get("to") ?? undefined,
    );

    return jsonData(result);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
