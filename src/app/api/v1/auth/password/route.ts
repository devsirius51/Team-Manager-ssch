import { NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import { changeUserPassword } from "@/server/auth/change-password";
import { requireAdminLike, requireSession } from "@/server/auth/require-session";

export async function PATCH(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      throw new ApiError(
        501,
        "Password change is only available when signed in with Supabase auth",
      );
    }

    const { supabase, user } = await requireSession();
    requireAdminLike(user);

    const body = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };

    if (!body.currentPassword?.trim()) {
      throw new ApiError(400, "Current password is required");
    }
    if (!body.newPassword?.trim()) {
      throw new ApiError(400, "New password is required");
    }

    await changeUserPassword(
      supabase,
      user.email,
      body.currentPassword,
      body.newPassword,
    );

    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
