import { NextRequest } from "next/server";
import { jsonData, jsonError } from "@/server/http/errors";
import {
  requireManagerLike,
  requireSession,
  resolveRequestedTeamId,
} from "@/server/auth/require-session";
import { getTeamRoster } from "@/server/teams/roster";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const requestedTeamId = request.nextUrl.searchParams.get("teamId");
    const teamId = resolveRequestedTeamId(user, requestedTeamId);

    const roster = await getTeamRoster(supabase, teamId);
    return jsonData(roster);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
