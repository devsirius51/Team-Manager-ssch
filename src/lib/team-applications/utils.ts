import { Application, ApplicationStatus } from "@/types";

export type TeamApplicationSort = "newest" | "oldest";

export interface TeamApplicationFilters {
  status?: ApplicationStatus | "all" | "active";
  bidderId?: string | "all";
  profileId?: string | "all";
  sort?: TeamApplicationSort;
}

export function isActiveApplicationStatus(status: ApplicationStatus): boolean {
  return (
    status !== ApplicationStatus.WON &&
    status !== ApplicationStatus.LOST &&
    status !== ApplicationStatus.WITHDRAWN
  );
}

export function filterTeamApplications<T extends Pick<Application, "status" | "bidderId" | "profileId" | "submittedAt">>(
  apps: T[],
  filters: TeamApplicationFilters,
): T[] {
  let list = apps;

  if (filters.status && filters.status !== "all") {
    if (filters.status === "active") {
      list = list.filter((a) => isActiveApplicationStatus(a.status));
    } else {
      list = list.filter((a) => a.status === filters.status);
    }
  }

  if (filters.bidderId && filters.bidderId !== "all") {
    list = list.filter((a) => a.bidderId === filters.bidderId);
  }

  if (filters.profileId && filters.profileId !== "all") {
    list = list.filter((a) => a.profileId === filters.profileId);
  }

  const sort = filters.sort ?? "newest";
  list = [...list].sort((a, b) => {
    const diff =
      new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    return sort === "newest" ? diff : -diff;
  });

  return list;
}

export function summarizeTeamApplications(
  apps: Pick<Application, "status">[],
) {
  return {
    total: apps.length,
    active: apps.filter((a) => isActiveApplicationStatus(a.status)).length,
    interviewStage: apps.filter(
      (a) =>
        a.status === ApplicationStatus.INTERVIEW_SCHEDULED ||
        a.status === ApplicationStatus.INTERVIEW_DONE ||
        a.status === ApplicationStatus.RECRUITER_REPLIED,
    ).length,
    wins: apps.filter((a) => a.status === ApplicationStatus.WON).length,
    lost: apps.filter((a) => a.status === ApplicationStatus.LOST).length,
  };
}

export const APPLICATION_STATUS_FILTER_LABELS: Record<
  ApplicationStatus | "all" | "active",
  string
> = {
  all: "All statuses",
  active: "Active only",
  [ApplicationStatus.SUBMITTED]: "Submitted",
  [ApplicationStatus.RECRUITER_REPLIED]: "Recruiter replied",
  [ApplicationStatus.INTERVIEW_SCHEDULED]: "Interview scheduled",
  [ApplicationStatus.INTERVIEW_DONE]: "Interview done",
  [ApplicationStatus.WON]: "Won",
  [ApplicationStatus.LOST]: "Lost",
  [ApplicationStatus.WITHDRAWN]: "Withdrawn",
  [ApplicationStatus.DRAFT]: "Draft",
};

export const TEAM_APPLICATIONS_METRICS = [
  {
    term: "Active",
    description:
      "Still in progress — not won, lost, or withdrawn. Count shown in summary above the table.",
  },
  {
    term: "Interview stage",
    description:
      "Recruiter replied, interview scheduled, or interview completed — needs caller or follow-up.",
  },
  {
    term: "Submitted",
    description: "Date the bidder marked the job as applied for this profile.",
  },
  {
    term: "Updated",
    description: "Last status change on the application (reply, interview, offer, etc.).",
  },
] as const;
