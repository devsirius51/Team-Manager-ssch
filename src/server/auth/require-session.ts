import { createClient } from "@/lib/supabase/server";
import { isAdminLike, isManagerLike } from "@/lib/auth/scope";
import { getSessionUser } from "@/server/auth/profile";
import { ApiError } from "@/server/http/errors";
import { User, UserRole, UserStatus } from "@/types";

export async function requireSession() {
  const supabase = await createClient();
  const user = await getSessionUser(supabase);

  if (!user) {
    throw new ApiError(401, "Unauthorized");
  }

  if (user.status !== UserStatus.ACTIVE) {
    throw new ApiError(403, "Account inactive");
  }

  return { supabase, user };
}

export function requireManagerLike(user: User) {
  if (!isManagerLike(user.role)) {
    throw new ApiError(403, "Forbidden");
  }
}

export function requireAdminLike(user: User) {
  if (!isAdminLike(user.role)) {
    throw new ApiError(403, "Forbidden");
  }
}

export function resolveRequestedTeamId(
  user: User,
  requestedTeamId?: string | null,
): string | null {
  if (isAdminLike(user.role)) {
    return requestedTeamId ?? null;
  }

  if (user.role === UserRole.MANAGER) {
    if (!user.teamId) {
      throw new ApiError(403, "Manager has no team assigned");
    }
    if (requestedTeamId && requestedTeamId !== user.teamId) {
      throw new ApiError(403, "Forbidden");
    }
    return user.teamId;
  }

  throw new ApiError(403, "Forbidden");
}

export function assertTeamAccess(user: User, teamId: string) {
  if (isAdminLike(user.role)) return;
  if (user.role === UserRole.MANAGER && user.teamId === teamId) return;
  throw new ApiError(403, "Forbidden");
}
