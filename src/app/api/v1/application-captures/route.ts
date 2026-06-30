import { NextRequest } from "next/server";
import { canApplyForJobs } from "@/lib/auth/scope";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import { requireSession } from "@/server/auth/require-session";
import {
  createApplicationCapture,
  listApplicationCaptures,
} from "@/server/application-captures/service";
import type { ApplicationCaptureType } from "@/types/application-captures";
import { UserRole } from "@/types";

const VALID_CAPTURE_TYPES: ApplicationCaptureType[] = [
  "step",
  "pre_submit",
  "confirmation",
];

const VIEW_ROLES = new Set<UserRole>([
  UserRole.BIDDER,
  UserRole.MANAGER,
  UserRole.ADMIN,
  UserRole.SUPER_ADMIN,
]);

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();

    if (!VIEW_ROLES.has(user.role)) {
      throw new ApiError(403, "Forbidden");
    }

    const params = request.nextUrl.searchParams;
    const jobId = params.get("jobId") ?? undefined;
    const profileId = params.get("profileId") ?? undefined;

    const captures = await listApplicationCaptures(supabase, {
      jobId,
      profileId,
    });

    return jsonData({ captures });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();

    if (!canApplyForJobs(user.role)) {
      throw new ApiError(403, "Only assigned team members can upload application captures");
    }

    const form = await request.formData();
    const jobId = form.get("jobId");
    const profileId = form.get("profileId");
    const pageUrl = form.get("pageUrl");
    const pageTitle = form.get("pageTitle");
    const captureType = form.get("captureType");
    const image = form.get("image");

    if (typeof jobId !== "string" || !jobId) {
      throw new ApiError(400, "jobId is required");
    }
    if (typeof profileId !== "string" || !profileId) {
      throw new ApiError(400, "profileId is required");
    }
    if (typeof pageUrl !== "string" || !pageUrl) {
      throw new ApiError(400, "pageUrl is required");
    }
    if (!(image instanceof File)) {
      throw new ApiError(400, "image file is required");
    }

    const resolvedCaptureType =
      typeof captureType === "string" &&
      VALID_CAPTURE_TYPES.includes(captureType as ApplicationCaptureType)
        ? (captureType as ApplicationCaptureType)
        : "pre_submit";

    const capture = await createApplicationCapture(supabase, user.id, user.role, {
      jobId,
      profileId,
      pageUrl,
      pageTitle: typeof pageTitle === "string" ? pageTitle : null,
      captureType: resolvedCaptureType,
      file: image,
      fileName: image.name,
      mimeType: image.type || "image/png",
    });

    return jsonData({ capture }, 201);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
