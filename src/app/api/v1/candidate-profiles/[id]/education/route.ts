import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/auth/require-session";
import { assertCanEditProfileExperiences } from "@/server/candidate-profiles/access";
import { replaceProfileEducation } from "@/server/candidate-profiles/education";
import { getCandidateProfileById } from "@/server/candidate-profiles/service";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import type { ProfileEducationInput } from "@/types/candidate-profiles";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireSession();
    const { id } = await context.params;
    const body = (await request.json()) as { education?: ProfileEducationInput[] };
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

    const education = await replaceProfileEducation(
      service,
      orgRow.organization_id,
      id,
      body.education ?? [],
    );

    return jsonData({ education });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
