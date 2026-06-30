import { NextRequest } from "next/server";
import { requireSession } from "@/server/auth/require-session";
import { listWorkTaskAssignments } from "@/server/work-tasks/service";
import { jsonData, jsonError } from "@/server/http/errors";
import type { WorkTaskAssignmentStatus } from "@/types/work-tasks";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    const params = request.nextUrl.searchParams;
    const status = (params.get("status") as WorkTaskAssignmentStatus | "all" | null) ?? "all";

    const result = await listWorkTaskAssignments(supabase, user, {
      status: status === "all" ? "all" : status,
      assigneeId: params.get("assigneeId"),
    });

    return jsonData(result);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
