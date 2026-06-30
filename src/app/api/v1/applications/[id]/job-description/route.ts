import { NextRequest } from "next/server";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import { requireSession } from "@/server/auth/require-session";
import { UserRole } from "@/types";

const VIEW_ROLES = new Set<UserRole>([
  UserRole.BIDDER,
  UserRole.MANAGER,
  UserRole.ADMIN,
  UserRole.SUPER_ADMIN,
]);

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { supabase, user } = await requireSession();
    const { id } = await context.params;

    if (!VIEW_ROLES.has(user.role)) {
      throw new ApiError(403, "Forbidden");
    }

    const { data: application, error } = await supabase
      .from("applications")
      .select(
        "id, bidder_id, job_description_snapshot, resume_file_name, resume_storage_path",
      )
      .eq("id", id)
      .maybeSingle();

    if (error) throw new ApiError(500, error.message);
    if (!application) throw new ApiError(404, "Application not found");

    if (user.role === UserRole.BIDDER && application.bidder_id !== user.id) {
      throw new ApiError(403, "Forbidden");
    }

    if (!application.job_description_snapshot) {
      throw new ApiError(404, "No job description stored for this application");
    }

    return jsonData({
      jobDescription: application.job_description_snapshot,
      hasResume: Boolean(application.resume_storage_path),
      resumeFileName: application.resume_file_name,
    });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
