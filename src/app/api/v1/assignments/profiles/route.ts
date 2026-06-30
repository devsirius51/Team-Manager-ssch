import { NextRequest } from "next/server";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import {
  requireManagerLike,
  requireSession,
  resolveRequestedTeamId,
} from "@/server/auth/require-session";
import {
  addProfileAssignment,
  getProfileAssignments,
  removeProfileAssignment,
} from "@/server/assignments/service";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const requestedTeamId = request.nextUrl.searchParams.get("teamId");
    const teamId = resolveRequestedTeamId(user, requestedTeamId);
    const data = await getProfileAssignments(supabase, teamId);

    return jsonData(data);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const body = (await request.json()) as {
      bidderId?: string;
      candidateProfileId?: string;
    };

    if (!body.bidderId || !body.candidateProfileId) {
      throw new ApiError(400, "bidderId and candidateProfileId are required");
    }

    const { data: actorProfile, error: actorError } = await supabase
      .from("profiles")
      .select("organization_id")
      .eq("id", user.id)
      .single();

    if (actorError || !actorProfile) {
      throw new ApiError(500, "Could not resolve organization");
    }

    const added = await addProfileAssignment(
      supabase,
      user.id,
      actorProfile.organization_id,
      body.bidderId,
      body.candidateProfileId,
    );

    if (!added) {
      throw new ApiError(409, "Profile already assigned to bidder");
    }

    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const bidderId = request.nextUrl.searchParams.get("bidderId");
    const candidateProfileId =
      request.nextUrl.searchParams.get("candidateProfileId");

    if (!bidderId || !candidateProfileId) {
      throw new ApiError(
        400,
        "bidderId and candidateProfileId query params are required",
      );
    }

    await removeProfileAssignment(supabase, bidderId, candidateProfileId);
    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
