import { NextRequest, NextResponse } from "next/server";
import { jsonError, ApiError } from "@/server/http/errors";
import { requireSession } from "@/server/auth/require-session";
import { getApplicationResumeSignedUrl } from "@/server/applications/apply-package";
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
      .select("id, bidder_id, organization_id")
      .eq("id", id)
      .maybeSingle();

    if (error) throw new ApiError(500, error.message);
    if (!application) throw new ApiError(404, "Application not found");

    if (user.role === UserRole.BIDDER && application.bidder_id !== user.id) {
      throw new ApiError(403, "Forbidden");
    }

    const signedUrl = await getApplicationResumeSignedUrl(supabase, id);
    return NextResponse.redirect(signedUrl);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
