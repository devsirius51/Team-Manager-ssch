import { NextRequest } from "next/server";
import { jsonData, jsonError } from "@/server/http/errors";
import {
  requireManagerLike,
  requireSession,
} from "@/server/auth/require-session";
import { listTeams } from "@/server/teams/roster";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const teams = await listTeams(supabase);
    return jsonData(teams);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
