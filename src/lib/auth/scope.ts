import { User, UserRole } from "@/types";

const JOB_APPLICATOR_ROLES: UserRole[] = [
  UserRole.BIDDER,
  UserRole.MANAGER,
  UserRole.ADMIN,
  UserRole.SUPER_ADMIN,
];

export function canApplyForJobs(role: UserRole): boolean {
  return JOB_APPLICATOR_ROLES.includes(role);
}

export function isManagerLike(role: UserRole): boolean {
  return (
    role === UserRole.MANAGER ||
    role === UserRole.ADMIN ||
    role === UserRole.SUPER_ADMIN
  );
}

export function isAdminLike(role: UserRole): boolean {
  return role === UserRole.ADMIN || role === UserRole.SUPER_ADMIN;
}

/** Managers: one team. Admins: all teams (`null`). */
export function resolveTeamScope(
  user: Pick<User, "role" | "teamId"> | null | undefined,
): string | null {
  if (!user) return null;
  if (user.role === UserRole.MANAGER) return user.teamId ?? null;
  if (isAdminLike(user.role)) return null;
  return user.teamId ?? null;
}
