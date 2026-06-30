import { NextRequest } from "next/server";
import { DEFAULT_PAGE_SIZE } from "@/modules/job-links/types";
import { parseJobLinkFiltersFromSearchParams } from "@/modules/job-links/parse-pool-filters";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import { requireManagerLike, requireSession } from "@/server/auth/require-session";
import { jobLinkRowsToCreateInputs } from "@/lib/jobs/job-link-utils";
import { createBulkManualJobs, createManualJob, listJobPool } from "@/server/jobs/service";
import { EmploymentType, WorkMode } from "@/types";
import type { JobLinkRowInput } from "@/types/jobs-pool";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const params = request.nextUrl.searchParams;
    const page = Math.max(1, Number(params.get("page") ?? "1") || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(params.get("limit") ?? String(DEFAULT_PAGE_SIZE)) || DEFAULT_PAGE_SIZE),
    );

    const result = await listJobPool(
      supabase,
      parseJobLinkFiltersFromSearchParams(params),
      page,
      limit,
    );
    return jsonData(result);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const body = (await request.json()) as {
      rows?: JobLinkRowInput[];
      skill?: string;
      title?: string;
      company?: string;
      url?: string;
      location?: string;
      description?: string;
      workMode?: WorkMode;
      employmentType?: EmploymentType;
    };

    if (Array.isArray(body.rows)) {
      if (body.rows.length === 0) {
        throw new ApiError(400, "Add at least one job link row");
      }
      if (!body.skill?.trim()) {
        throw new ApiError(400, "Skill is required when adding job links");
      }

      const jobs = jobLinkRowsToCreateInputs(body.rows, body.skill);
      const result = await createBulkManualJobs(supabase, user.id, jobs);
      return jsonData(result, 201);
    }

    const job = await createManualJob(supabase, user.id, {
      title: body.title ?? "",
      company: body.company ?? "",
      url: body.url ?? "",
      location: body.location,
      description: body.description,
      workMode: body.workMode,
      employmentType: body.employmentType,
    });

    return jsonData({ id: job.id }, 201);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
