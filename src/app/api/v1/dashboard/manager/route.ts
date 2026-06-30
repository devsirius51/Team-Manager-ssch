import { isReportingDateRange } from "@/lib/dashboard/date-range";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import {
  requireManagerLike,
  requireSession,
  resolveRequestedTeamId,
} from "@/server/auth/require-session";
import { getManagerDashboardMetrics } from "@/server/dashboard/manager";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const params = request.nextUrl.searchParams;
    const rangeParam = params.get("range") ?? "this_week";
    if (!isReportingDateRange(rangeParam)) {
      throw new ApiError(400, "Invalid range");
    }

    const teamId = resolveRequestedTeamId(user, params.get("teamId"));
    const metrics = await getManagerDashboardMetrics(
      supabase,
      teamId,
      rangeParam,
      params.get("from") ?? undefined,
      params.get("to") ?? undefined,
    );

    return jsonData(metrics);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
