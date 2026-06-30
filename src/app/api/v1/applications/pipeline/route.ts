import { NextRequest } from "next/server";
import { jsonData, jsonError } from "@/server/http/errors";
import {
  requireManagerLike,
  requireSession,
  resolveRequestedTeamId,
} from "@/server/auth/require-session";
import { getApplicationPipeline } from "@/server/applications/pipeline";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const teamId = resolveRequestedTeamId(
      user,
      request.nextUrl.searchParams.get("teamId"),
    );
    const pipeline = await getApplicationPipeline(supabase, teamId);
    return jsonData(pipeline);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
