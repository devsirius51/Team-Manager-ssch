import {
  mockApplications,
  mockInterviews,
  mockProfiles,
} from "@/lib/mock/data";
import { getBidderProfileAssignmentsMap } from "@/lib/mock/bidder-profiles";
import { MOCK_USERS } from "@/lib/mock/users";
import {
  Application,
  ApplicationStatus,
  Interview,
  InterviewOutcome,
  InterviewStatus,
  Profile,
  User,
  UserRole,
  UserStatus,
} from "@/types";

export interface BidderRosterRow {
  id: string;
  name: string;
  email: string;
  teamName: string;
  profiles: string[];
  totalApplications: number;
  activeApplications: number;
}

export interface CallerRosterRow {
  id: string;
  name: string;
  email: string;
  teamName: string;
  scheduledInterviews: number;
  pendingOutcomes: number;
  completedInterviews: number;
  passRate: number;
}

export interface BidderRosterDetail {
  user: User;
  joinedAt: string;
  lastActiveAt: string;
  assignedProfiles: Profile[];
  stats: {
    totalApplications: number;
    activeApplications: number;
    interviews: number;
    wins: number;
    lost: number;
    withdrawn: number;
    interviewRate: number;
  };
  recentApplications: Application[];
  managerNotes: string;
  weeklyTarget: number;
}

export interface CallerRosterDetail {
  user: User;
  joinedAt: string;
  lastActiveAt: string;
  stats: {
    totalInterviews: number;
    scheduled: number;
    completed: number;
    pendingOutcomes: number;
    passed: number;
    failed: number;
    passRate: number;
    recordingsUploaded: number;
  };
  profilesCovered: Profile[];
  recentInterviews: Interview[];
  managerNotes: string;
  timezone: string;
}

export interface ProfileRosterDetail {
  profile: Profile;
  providerEmail: string;
  assignedBidders: { id: string; name: string; email: string }[];
  stats: {
    totalApplications: number;
    activeApplications: number;
    interviews: number;
    wins: number;
    interviewRate: number;
  };
  recentApplications: Application[];
  recentInterviews: Interview[];
  resumeVariants: string[];
  managerNotes: string;
  availabilityNote: string;
}

const BIDDER_META: Record<string, { joinedAt: string; lastActiveAt: string; notes: string; weeklyTarget: number }> = {
  "u-bidder-1": {
    joinedAt: "2025-11-04T09:00:00.000Z",
    lastActiveAt: "2026-06-21T08:15:00.000Z",
    notes:
      "Strong volume on Sam and Riley profiles. Keeps skip reasons accurate. Watch duplicate applies on j-1.",
    weeklyTarget: 25,
  },
  "u-bidder-2": {
    joinedAt: "2026-02-10T09:00:00.000Z",
    lastActiveAt: "2026-06-20T16:40:00.000Z",
    notes:
      "Newer bidder — solid follow-through on Sam Chen only. Needs coaching on tailoring resume labels.",
    weeklyTarget: 18,
  },
};

const CALLER_META: Record<string, { joinedAt: string; lastActiveAt: string; notes: string; timezone: string }> = {
  "u-caller-1": {
    joinedAt: "2025-09-12T09:00:00.000Z",
    lastActiveAt: "2026-06-21T07:30:00.000Z",
    notes:
      "Primary caller for Alpha Team. Uploads recordings within 24h. Strong pass rate on senior roles.",
    timezone: "America/New_York",
  },
  "u-caller-2": {
    joinedAt: "2026-01-08T09:00:00.000Z",
    lastActiveAt: "2026-06-19T18:00:00.000Z",
    notes:
      "Covers overflow screens. Follow up on pending outcomes from last week — two still open.",
    timezone: "America/Chicago",
  },
};

const PROFILE_META: Record<string, { providerEmail: string; notes: string; availability: string }> = {
  "p-1": {
    providerEmail: "provider@agency.com",
    notes:
      "Top performer — prioritize for staff-level remote roles. Sam prefers morning screens only.",
    availability: "Available Mon–Thu, 9 AM–2 PM ET for live calls",
  },
  "p-2": {
    providerEmail: "bidder2@agency.com",
    notes:
      "Riley profile strong for backend/Go roles. Pause new applies if two interviews same day.",
    availability: "Available afternoons ET; no Fridays",
  },
  "p-3": {
    providerEmail: "provider@agency.com",
    notes: "Paused bench — do not assign new applications until provider reactivates.",
    availability: "Paused — not scheduling interviews",
  },
};

export function getTeamBidders(teamId?: string | null): User[] {
  return MOCK_USERS.filter(
    (u) =>
      u.role === UserRole.BIDDER &&
      u.status === UserStatus.ACTIVE &&
      (!teamId || u.teamId === teamId),
  );
}

export function getTeamCallers(teamId?: string | null): User[] {
  return MOCK_USERS.filter(
    (u) =>
      u.role === UserRole.CALLER &&
      u.status === UserStatus.ACTIVE &&
      (!teamId || u.teamId === teamId),
  );
}

export function getUserById(id: string): User | undefined {
  return MOCK_USERS.find((u) => u.id === id);
}

export function getBidderRosterRows(teamId?: string | null): BidderRosterRow[] {
  return getTeamBidders(teamId).map((bidder) => {
    const profileIds = getBidderProfileAssignmentsMap()[bidder.id] ?? [];
    const profiles = mockProfiles.filter((p) => profileIds.includes(p.id));
    const apps = mockApplications.filter((a) => a.bidderId === bidder.id);

    return {
      id: bidder.id,
      name: `${bidder.firstName} ${bidder.lastName}`,
      email: bidder.email,
      teamName: bidder.teamName ?? "—",
      profiles: profiles.map((p) => p.displayName),
      totalApplications: apps.length,
      activeApplications: apps.filter(
        (a) =>
          a.status !== ApplicationStatus.WON &&
          a.status !== ApplicationStatus.LOST &&
          a.status !== ApplicationStatus.WITHDRAWN,
      ).length,
    };
  });
}

export function getCallerRosterRows(teamId?: string | null): CallerRosterRow[] {
  return getTeamCallers(teamId).map((caller) => {
    const interviews = mockInterviews.filter((i) => i.callerId === caller.id);
    const completed = interviews.filter((i) => i.status === InterviewStatus.COMPLETED);
    const passed = completed.filter(
      (i) =>
        i.outcome === InterviewOutcome.PASSED ||
        i.outcome === InterviewOutcome.NEXT_ROUND,
    );

    return {
      id: caller.id,
      name: `${caller.firstName} ${caller.lastName}`,
      email: caller.email,
      teamName: caller.teamName ?? "—",
      scheduledInterviews: interviews.filter(
        (i) => i.status === InterviewStatus.SCHEDULED,
      ).length,
      pendingOutcomes: interviews.filter(
        (i) => i.outcome === InterviewOutcome.PENDING,
      ).length,
      completedInterviews: completed.length,
      passRate:
        completed.length === 0
          ? 0
          : Math.round((passed.length / completed.length) * 100),
    };
  });
}

function computeInterviewRate(apps: Application[], interviews: Interview[]): number {
  if (apps.length === 0) return 0;
  const appIds = new Set(apps.map((a) => a.id));
  const linked = interviews.filter((i) => appIds.has(i.applicationId));
  return Math.round((linked.length / apps.length) * 100);
}

export function getBidderRosterDetail(bidderId: string): BidderRosterDetail | null {
  const user = getUserById(bidderId);
  if (!user || user.role !== UserRole.BIDDER) return null;

  const profileIds = getBidderProfileAssignmentsMap()[bidderId] ?? [];
  const assignedProfiles = mockProfiles.filter((p) => profileIds.includes(p.id));
  const apps = mockApplications.filter((a) => a.bidderId === bidderId);
  const appIds = new Set(apps.map((a) => a.id));
  const interviews = mockInterviews.filter((i) => appIds.has(i.applicationId));
  const meta = BIDDER_META[bidderId];

  return {
    user,
    joinedAt: meta?.joinedAt ?? "2026-01-01T09:00:00.000Z",
    lastActiveAt: meta?.lastActiveAt ?? apps[0]?.updatedAt ?? "2026-06-01T09:00:00.000Z",
    assignedProfiles,
    stats: {
      totalApplications: apps.length,
      activeApplications: apps.filter(
        (a) =>
          a.status !== ApplicationStatus.WON &&
          a.status !== ApplicationStatus.LOST &&
          a.status !== ApplicationStatus.WITHDRAWN,
      ).length,
      interviews: interviews.length,
      wins: apps.filter((a) => a.status === ApplicationStatus.WON).length,
      lost: apps.filter((a) => a.status === ApplicationStatus.LOST).length,
      withdrawn: apps.filter((a) => a.status === ApplicationStatus.WITHDRAWN).length,
      interviewRate: computeInterviewRate(apps, interviews),
    },
    recentApplications: [...apps]
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )
      .slice(0, 8),
    managerNotes: meta?.notes ?? "No manager notes yet.",
    weeklyTarget: meta?.weeklyTarget ?? 20,
  };
}

export function getCallerRosterDetail(callerId: string): CallerRosterDetail | null {
  const user = getUserById(callerId);
  if (!user || user.role !== UserRole.CALLER) return null;

  const interviews = mockInterviews.filter((i) => i.callerId === callerId);
  const completed = interviews.filter((i) => i.status === InterviewStatus.COMPLETED);
  const passed = completed.filter(
    (i) =>
      i.outcome === InterviewOutcome.PASSED ||
      i.outcome === InterviewOutcome.NEXT_ROUND,
  );
  const profileIds = new Set<string>();
  interviews.forEach((i) => {
    const app = mockApplications.find((a) => a.id === i.applicationId);
    if (app) profileIds.add(app.profileId);
  });
  const meta = CALLER_META[callerId];

  return {
    user,
    joinedAt: meta?.joinedAt ?? "2026-01-01T09:00:00.000Z",
    lastActiveAt: meta?.lastActiveAt ?? interviews[0]?.scheduledAt ?? "2026-06-01T09:00:00.000Z",
    stats: {
      totalInterviews: interviews.length,
      scheduled: interviews.filter((i) => i.status === InterviewStatus.SCHEDULED).length,
      completed: completed.length,
      pendingOutcomes: interviews.filter((i) => i.outcome === InterviewOutcome.PENDING).length,
      passed: passed.length,
      failed: completed.filter((i) => i.outcome === InterviewOutcome.FAILED).length,
      passRate:
        completed.length === 0 ? 0 : Math.round((passed.length / completed.length) * 100),
      recordingsUploaded: interviews.filter((i) => i.recordingUrl).length,
    },
    profilesCovered: mockProfiles.filter((p) => profileIds.has(p.id)),
    recentInterviews: [...interviews]
      .sort(
        (a, b) =>
          new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
      )
      .slice(0, 8),
    managerNotes: meta?.notes ?? "No manager notes yet.",
    timezone: meta?.timezone ?? "America/New_York",
  };
}

export function getProfileRosterDetail(profileId: string): ProfileRosterDetail | null {
  const profile = mockProfiles.find((p) => p.id === profileId);
  if (!profile) return null;

  const assignedBidders = Object.entries(getBidderProfileAssignmentsMap())
    .filter(([, ids]) => ids.includes(profileId))
    .map(([bidderId]) => {
      const user = getUserById(bidderId);
      return user
        ? {
            id: user.id,
            name: `${user.firstName} ${user.lastName}`,
            email: user.email,
          }
        : null;
    })
    .filter((b): b is { id: string; name: string; email: string } => b !== null);

  const apps = mockApplications.filter((a) => a.profileId === profileId);
  const appIds = new Set(apps.map((a) => a.id));
  const interviews = mockInterviews.filter((i) => appIds.has(i.applicationId));
  const meta = PROFILE_META[profileId];

  const resumeVariants = [
    ...new Set(
      apps
        .map((a) => a.resumeUsed?.label)
        .filter((label): label is string => Boolean(label)),
    ),
  ];

  return {
    profile,
    providerEmail: meta?.providerEmail ?? "—",
    assignedBidders,
    stats: {
      totalApplications: apps.length,
      activeApplications: profile.stats.activeApplications,
      interviews: profile.stats.interviews,
      wins: profile.stats.wins,
      interviewRate: computeInterviewRate(apps, interviews),
    },
    recentApplications: [...apps]
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )
      .slice(0, 8),
    recentInterviews: [...interviews]
      .sort(
        (a, b) =>
          new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
      )
      .slice(0, 6),
    resumeVariants,
    managerNotes: meta?.notes ?? "No manager notes yet.",
    availabilityNote: meta?.availability ?? "Availability not recorded.",
  };
}
