import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import {
  requireManagerLike,
  requireSession,
} from "@/server/auth/require-session";
import {
  createCandidateProfile,
  listCandidateProfiles,
  listProfileProviders,
} from "@/server/candidate-profiles/service";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import { ProfileStatus } from "@/types";
import type { CreateCandidateProfileInput } from "@/types/candidate-profiles";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const [profiles, providers] = await Promise.all([
      listCandidateProfiles(supabase),
      listProfileProviders(supabase),
    ]);

    return jsonData({ profiles, providers });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await requireSession();
    requireManagerLike(user);

    const body = (await request.json()) as CreateCandidateProfileInput;

    if (!body.displayName?.trim() || !body.title?.trim()) {
      throw new ApiError(400, "Display name and title are required");
    }

    const service = createServiceClient();
    const profile = await createCandidateProfile(service, user.id, {
      providerId: body.providerId,
      displayName: body.displayName,
      title: body.title,
      summary: body.summary,
      skills: body.skills,
      status: body.status ?? ProfileStatus.ACTIVE,
      linkedInUrl: body.linkedInUrl,
      managerNotes: body.managerNotes,
    });

    return jsonData({ profile }, 201);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
