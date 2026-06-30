import { NextRequest } from "next/server";
import { jsonData, jsonError } from "@/server/http/errors";
import {
  requireManagerLike,
  requireSession,
  resolveRequestedTeamId,
} from "@/server/auth/require-session";
import { getInterviewAssignments } from "@/server/assignments/service";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const requestedTeamId = request.nextUrl.searchParams.get("teamId");
    const teamId = resolveRequestedTeamId(user, requestedTeamId);
    const rows = await getInterviewAssignments(supabase, teamId);

    return jsonData(rows);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
