import { NextRequest } from "next/server";
import { isReportingDateRange } from "@/lib/dashboard/date-range";
import { isManagerLike } from "@/lib/auth/scope";
import { createServiceClient } from "@/lib/supabase/server";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import {
  requireSession,
  resolveRequestedTeamId,
} from "@/server/auth/require-session";
import { createScheduledInterview } from "@/server/interviews/create";
import { listInterviews } from "@/server/interviews/list";
import type {
  InterviewListSort,
  InterviewListViewFilter,
} from "@/types/interviews-list";
import type { CreateScheduledInterviewInput } from "@/types/scheduled-interviews";
import { UserRole } from "@/types";

function parseViewFilter(value: string | null): InterviewListViewFilter {
  return value === "needs-action" ? "needs-action" : "all";
}

function parseSort(value: string | null): InterviewListSort {
  return value === "oldest" ? "oldest" : "newest";
}

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    const params = request.nextUrl.searchParams;

    const rangeParam = params.get("range") ?? "this_month";
    if (!isReportingDateRange(rangeParam)) {
      throw new ApiError(400, "Invalid range");
    }

    let teamId: string | null = null;
    let callerId: string | null = null;

    if (user.role === UserRole.CALLER) {
      callerId = user.id;
    } else if (isManagerLike(user.role)) {
      teamId = resolveRequestedTeamId(user, params.get("teamId"));
    } else {
      throw new ApiError(403, "Forbidden");
    }

    const result = await listInterviews(supabase, {
      teamId,
      callerId,
      range: rangeParam,
      customFrom: params.get("from") ?? undefined,
      customTo: params.get("to") ?? undefined,
      viewFilter: parseViewFilter(params.get("filter")),
      sort: parseSort(params.get("sort")),
    });

    return jsonData(result);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await requireSession();

    if (user.role !== UserRole.BIDDER && !isManagerLike(user.role)) {
      throw new ApiError(403, "Forbidden");
    }

    const body = (await request.json()) as CreateScheduledInterviewInput;

    const service = createServiceClient();
    const interview = await createScheduledInterview(service, user, body);

    return jsonData({ interview }, 201);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
