import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import {
  requireManagerLike,
  requireSession,
} from "@/server/auth/require-session";
import { assertCanAccessCandidateProfile } from "@/server/candidate-profiles/access";
import { listProfileEducation } from "@/server/candidate-profiles/education";
import { listProfileExperiences } from "@/server/candidate-profiles/experiences";
import {
  deleteCandidateProfile,
  getCandidateProfileById,
  updateCandidateProfile,
} from "@/server/candidate-profiles/service";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import type { UpdateCandidateProfileInput } from "@/types/candidate-profiles";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireSession();
    const { id } = await context.params;
    const service = createServiceClient();

    await assertCanAccessCandidateProfile(service, user, id);

    const profile = await getCandidateProfileById(service, id);
    if (!profile) {
      throw new ApiError(404, "Profile not found");
    }

    const [experiences, education] = await Promise.all([
      listProfileExperiences(service, id),
      listProfileEducation(service, id),
    ]);

    return jsonData({ profile: { ...profile, experiences, education } });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireSession();
    requireManagerLike(user);

    const { id } = await context.params;
    const body = (await request.json()) as UpdateCandidateProfileInput;

    const service = createServiceClient();
    const profile = await updateCandidateProfile(service, user.id, id, body);

    return jsonData({ profile });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireSession();
    requireManagerLike(user);

    const { id } = await context.params;
    const service = createServiceClient();
    await deleteCandidateProfile(service, id);

    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
