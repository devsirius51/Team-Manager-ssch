import { NextRequest } from "next/server";
import { isReportingDateRange } from "@/lib/dashboard/date-range";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import {
  requireManagerLike,
  requireSession,
  resolveRequestedTeamId,
} from "@/server/auth/require-session";
import { getManagerReports } from "@/server/reports/manager";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const params = request.nextUrl.searchParams;
    const rangeParam = params.get("range") ?? "this_month";
    if (!isReportingDateRange(rangeParam)) {
      throw new ApiError(400, "Invalid range");
    }

    const teamId = resolveRequestedTeamId(user, params.get("teamId"));
    const bidderId = params.get("bidderId") ?? "all";

    const result = await getManagerReports(
      supabase,
      teamId,
      rangeParam,
      params.get("from") ?? undefined,
      params.get("to") ?? undefined,
      bidderId,
    );

    return jsonData(result);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
