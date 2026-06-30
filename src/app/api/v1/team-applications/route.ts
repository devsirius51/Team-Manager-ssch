import { NextRequest } from "next/server";
import { isReportingDateRange } from "@/lib/dashboard/date-range";
import type { TeamApplicationFilters } from "@/lib/team-applications/utils";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import {
  requireManagerLike,
  requireSession,
  resolveRequestedTeamId,
} from "@/server/auth/require-session";
import { listTeamApplications } from "@/server/applications/team-list";

function parseFilters(params: URLSearchParams): TeamApplicationFilters {
  const status = params.get("status");
  return {
    status: (status as TeamApplicationFilters["status"] | null) ?? "all",
    bidderId: params.get("bidderId") ?? "all",
    profileId: params.get("profileId") ?? "all",
    sort: (params.get("sort") as TeamApplicationFilters["sort"] | null) ?? "newest",
  };
}

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const params = request.nextUrl.searchParams;
    const rangeParam = params.get("range") ?? "last_90_days";
    if (!isReportingDateRange(rangeParam)) {
      throw new ApiError(400, "Invalid range");
    }

    const teamId = resolveRequestedTeamId(user, params.get("teamId"));
    const result = await listTeamApplications(
      supabase,
      teamId,
      rangeParam,
      params.get("from") ?? undefined,
      params.get("to") ?? undefined,
      parseFilters(params),
    );

    return jsonData(result);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
