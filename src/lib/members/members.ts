import { User, UserRole } from "@/types";

export interface MemberSection {
  role: UserRole;
  title: string;
}

export const MEMBER_SECTIONS: MemberSection[] = [
  { role: UserRole.CALLER, title: "Callers" },
  { role: UserRole.BIDDER, title: "Bidders" },
  { role: UserRole.MANAGER, title: "Managers" },
  { role: UserRole.ADMIN, title: "Admins" },
  { role: UserRole.SUPER_ADMIN, title: "Super admin" },
];

const MEMBER_LIST_ROLES = new Set(MEMBER_SECTIONS.map((section) => section.role));

export function groupMembersByRole(users: User[]): Record<UserRole, User[]> {
  const grouped = Object.fromEntries(
    MEMBER_SECTIONS.map((section) => [section.role, [] as User[]]),
  ) as Record<UserRole, User[]>;

  for (const user of users) {
    if (MEMBER_LIST_ROLES.has(user.role)) {
      grouped[user.role].push(user);
    }
  }

  for (const section of MEMBER_SECTIONS) {
    grouped[section.role].sort((a, b) =>
      `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`),
    );
  }

  return grouped;
}

/** Roles the signed-in operator may create from the Members page. */
export function getCreatableMemberRoles(actorRole: UserRole): UserRole[] {
  if (actorRole === UserRole.SUPER_ADMIN) {
    return [
      UserRole.CALLER,
      UserRole.BIDDER,
      UserRole.MANAGER,
      UserRole.ADMIN,
    ];
  }
  if (actorRole === UserRole.ADMIN) {
    return [UserRole.CALLER, UserRole.BIDDER, UserRole.MANAGER];
  }
  if (actorRole === UserRole.MANAGER) {
    return [UserRole.CALLER, UserRole.BIDDER];
  }
  return [];
}

/** Member list sections visible for the signed-in operator. */
export function getVisibleMemberSections(actorRole: UserRole): MemberSection[] {
  if (actorRole === UserRole.MANAGER) {
    return MEMBER_SECTIONS.filter(
      (section) =>
        section.role !== UserRole.ADMIN &&
        section.role !== UserRole.SUPER_ADMIN,
    );
  }
  return MEMBER_SECTIONS;
}

export function memberRoleLabel(role: UserRole): string {
  switch (role) {
    case UserRole.CALLER:
      return "Caller";
    case UserRole.BIDDER:
      return "Bidder";
    case UserRole.MANAGER:
      return "Manager";
    case UserRole.ADMIN:
      return "Admin";
    case UserRole.SUPER_ADMIN:
      return "Super admin";
    default:
      return role;
  }
}

export function memberRequiresTeam(role: UserRole): boolean {
  return (
    role === UserRole.CALLER ||
    role === UserRole.BIDDER ||
    role === UserRole.MANAGER
  );
}

/** Whether the actor may pause, reactivate, or delete the target member. */
export function canManageMember(
  actor: Pick<User, "id" | "role" | "teamId">,
  target: Pick<User, "id" | "role" | "teamId">,
): boolean {
  if (actor.id === target.id) return false;

  if (actor.role === UserRole.SUPER_ADMIN) {
    return true;
  }

  if (actor.role === UserRole.ADMIN) {
    return (
      target.role === UserRole.CALLER ||
      target.role === UserRole.BIDDER ||
      target.role === UserRole.MANAGER
    );
  }

  if (actor.role === UserRole.MANAGER) {
    return (
      (target.role === UserRole.CALLER || target.role === UserRole.BIDDER) &&
      actor.teamId != null &&
      target.teamId === actor.teamId
    );
  }

  return false;
}
