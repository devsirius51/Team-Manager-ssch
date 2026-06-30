import {
  BarChart3,
  Briefcase,
  Building2,
  CalendarDays,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Link2,
  ListTodo,
  MessageSquarePlus,
  Phone,
  ScrollText,
  Settings,
  UserCircle,
  Users,
  type LucideIcon,
} from "lucide-react";
import { UserRole } from "@/types";
import { isAdminLike, isManagerLike } from "@/lib/auth/scope";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: UserRole[];
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: [
      UserRole.CALLER,
      UserRole.PROFILE_PROVIDER,
      UserRole.MANAGER,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ],
  },
  {
    label: "Applications",
    href: "/jobs",
    icon: FileText,
    roles: [
      UserRole.BIDDER,
      UserRole.MANAGER,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ],
  },
  {
    label: "Resume generator",
    href: "/generate-resume",
    icon: ScrollText,
    roles: [UserRole.BIDDER, UserRole.MANAGER, UserRole.ADMIN, UserRole.SUPER_ADMIN],
  },
  {
    label: "Schedule",
    href: "/schedule",
    icon: CalendarDays,
    roles: [
      UserRole.BIDDER,
      UserRole.CALLER,
      UserRole.MANAGER,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ],
  },
  {
    label: "Work tasks",
    href: "/work-tasks",
    icon: ListTodo,
    roles: [
      UserRole.BIDDER,
      UserRole.CALLER,
      UserRole.PROFILE_PROVIDER,
      UserRole.MANAGER,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ],
  },
  {
    label: "My applications",
    href: "/my-applications",
    icon: ClipboardList,
    roles: [
      UserRole.BIDDER,
      UserRole.MANAGER,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ],
  },
  {
    label: "My Profiles",
    href: "/profiles/my-profiles",
    icon: UserCircle,
    roles: [
      UserRole.BIDDER,
      UserRole.MANAGER,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ],
  },
  {
    label: "Reports",
    href: "/weekly-review",
    icon: BarChart3,
    roles: [UserRole.BIDDER],
  },
  {
    label: "Bid Rules",
    href: "/bid-rules",
    icon: ScrollText,
    roles: [UserRole.BIDDER],
  },
  {
    label: "Feedback",
    href: "/feedback",
    icon: MessageSquarePlus,
    roles: [UserRole.BIDDER],
  },
  {
    label: "Team applications",
    href: "/team-applications",
    icon: FileText,
    roles: [UserRole.MANAGER, UserRole.ADMIN, UserRole.SUPER_ADMIN],
  },
  {
    label: "My Applications",
    href: "/applications",
    icon: ClipboardList,
    roles: [
      UserRole.PROFILE_PROVIDER,
      UserRole.MANAGER,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ],
  },
  {
    label: "Interviews",
    href: "/interviews",
    icon: Phone,
    roles: [
      UserRole.CALLER,
      UserRole.MANAGER,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ],
  },
  {
    label: "My Profile",
    href: "/profiles/me",
    icon: UserCircle,
    roles: [UserRole.PROFILE_PROVIDER],
  },
  {
    label: "Bench profiles",
    href: "/bench-profiles",
    icon: UserCircle,
    roles: [UserRole.MANAGER, UserRole.ADMIN, UserRole.SUPER_ADMIN],
  },
  {
    label: "Team roster",
    href: "/team-roster",
    icon: Users,
    roles: [UserRole.MANAGER],
  },
  {
    label: "Assignments",
    href: "/assignments",
    icon: Link2,
    roles: [UserRole.MANAGER, UserRole.ADMIN, UserRole.SUPER_ADMIN],
  },
  {
    label: "Reports",
    href: "/reports",
    icon: BarChart3,
    roles: [UserRole.MANAGER, UserRole.ADMIN, UserRole.SUPER_ADMIN],
  },
  {
    label: "Members",
    href: "/users",
    icon: Users,
    roles: [UserRole.MANAGER, UserRole.ADMIN, UserRole.SUPER_ADMIN],
  },
  {
    label: "Job Sources",
    href: "/job-sources",
    icon: Briefcase,
    roles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
    roles: [UserRole.MANAGER, UserRole.ADMIN, UserRole.SUPER_ADMIN],
  },
  {
    label: "Audit Log",
    href: "/audit",
    icon: ScrollText,
    roles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
  },
  {
    label: "My account",
    href: "/account",
    icon: UserCircle,
    roles: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
  },
  {
    label: "Organizations",
    href: "/organizations",
    icon: Building2,
    roles: [UserRole.SUPER_ADMIN],
  },
];

export function getNavItemLabel(item: NavItem, role: UserRole): string {
  if (item.href === "/jobs" && isManagerLike(role)) {
    return "Jobs";
  }
  if (item.href === "/team-applications") {
    return isAdminLike(role) ? "All applications" : "Team applications";
  }
  if (item.href === "/applications") {
    if (isManagerLike(role)) {
      return "Application Pipeline";
    }
    if (role === UserRole.PROFILE_PROVIDER) {
      return "Profile usage";
    }
  }
  return item.label;
}

export function getNavForRole(role: UserRole): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export function canAccessRoute(role: UserRole, pathname: string): boolean {
  const nav = getNavForRole(role);
  if (
    nav.some(
      (item) =>
        pathname === item.href || pathname.startsWith(`${item.href}/`),
    )
  ) {
    return true;
  }

  // Team roster detail pages (admins reach roster via dashboard, not nav)
  if (
    isManagerLike(role) &&
    (pathname === "/team-roster" || pathname.startsWith("/team-roster/"))
  ) {
    return true;
  }

  // Profile detail pages linked from team roster
  if (
    isManagerLike(role) &&
    isManagerProfileDetailRoute(pathname)
  ) {
    return true;
  }

  return false;
}

function isManagerProfileDetailRoute(pathname: string): boolean {
  if (!pathname.startsWith("/profiles/")) return false;
  const segment = pathname.slice("/profiles/".length).split("/")[0];
  return segment !== "" && segment !== "me" && segment !== "my-profiles";
}

export function getDefaultRouteForRole(role: UserRole): string {
  if (role === UserRole.BIDDER) return "/jobs";
  return "/dashboard";
}
