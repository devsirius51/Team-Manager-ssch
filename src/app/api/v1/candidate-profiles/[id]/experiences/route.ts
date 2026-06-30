import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/auth/require-session";
import { assertCanEditProfileExperiences } from "@/server/candidate-profiles/access";
import { replaceProfileExperiences } from "@/server/candidate-profiles/experiences";
import { getCandidateProfileById } from "@/server/candidate-profiles/service";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import type { ProfileWorkExperienceInput } from "@/types/candidate-profiles";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireSession();
    const { id } = await context.params;
    const body = (await request.json()) as { experiences?: ProfileWorkExperienceInput[] };
    const service = createServiceClient();

    await assertCanEditProfileExperiences(service, user, id);

    const profile = await getCandidateProfileById(service, id);
    if (!profile) {
      throw new ApiError(404, "Profile not found");
    }

    const { data: orgRow, error: orgError } = await service
      .from("candidate_profiles")
      .select("organization_id")
      .eq("id", id)
      .single();

    if (orgError || !orgRow?.organization_id) {
      throw new ApiError(404, "Profile not found");
    }

    const experiences = await replaceProfileExperiences(
      service,
      orgRow.organization_id,
      id,
      body.experiences ?? [],
    );

    return jsonData({ experiences });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
