import { NextRequest, NextResponse } from "next/server";
import { jsonError, ApiError } from "@/server/http/errors";
import { requireSession } from "@/server/auth/require-session";
import { getApplicationCaptureFileUrl } from "@/server/application-captures/service";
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

    const { signedUrl } = await getApplicationCaptureFileUrl(supabase, id);
    return NextResponse.redirect(signedUrl);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
