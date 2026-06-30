import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { jobLinkRowsToCreateInputs } from "@/lib/jobs/job-link-utils";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import { requireManagerLike, requireSession } from "@/server/auth/require-session";
import { createBulkManualJobs, deleteJobs } from "@/server/jobs/service";
import type { JobLinkRowInput } from "@/types/jobs-pool";

/** @deprecated Prefer POST /api/v1/jobs with { rows } — kept for older clients */
export async function POST(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const body = (await request.json()) as { rows?: JobLinkRowInput[] };
    if (!body.rows?.length) {
      throw new ApiError(400, "Add at least one job link row");
    }

    const jobs = jobLinkRowsToCreateInputs(body.rows);
    const result = await createBulkManualJobs(supabase, user.id, jobs);

    return jsonData(result, 201);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const body = (await request.json()) as { ids?: string[] };
    if (!body.ids?.length) {
      throw new ApiError(400, "No job IDs provided");
    }

    const service = createServiceClient();

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("organization_id")
      .eq("id", user.id)
      .single();

    if (profileError || !profile?.organization_id) {
      throw new ApiError(500, "Could not resolve organization");
    }

    const result = await deleteJobs(service, profile.organization_id, body.ids);
    return jsonData(result);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
