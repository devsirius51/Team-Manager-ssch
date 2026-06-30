import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/server/http/errors";

const MIN_PASSWORD_LENGTH = 8;

export function validateNewPassword(password: string): void {
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new ApiError(
      400,
      `New password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    );
  }
}

export async function changeUserPassword(
  supabase: SupabaseClient,
  email: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  validateNewPassword(newPassword);

  if (currentPassword === newPassword) {
    throw new ApiError(400, "New password must be different from the current password");
  }

  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password: currentPassword,
  });

  if (verifyError) {
    throw new ApiError(401, "Current password is incorrect");
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (updateError) {
    throw new ApiError(400, updateError.message);
  }
}
