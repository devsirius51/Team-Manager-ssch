import { reportSeedApplications } from "@/lib/mock/report-seed";
import { getTeamBidders, getUserById } from "@/lib/mock/team-roster";
import { mockApplications } from "@/lib/mock/data";
import {
  APPLICATION_STATUS_FILTER_LABELS,
  filterTeamApplications,
  isActiveApplicationStatus,
  summarizeTeamApplications,
  TEAM_APPLICATIONS_METRICS,
  type TeamApplicationFilters,
  type TeamApplicationSort,
} from "@/lib/team-applications/utils";
import { Application, ApplicationStatus, UserRole } from "@/types";

export type { TeamApplicationFilters, TeamApplicationSort };
export {
  APPLICATION_STATUS_FILTER_LABELS,
  filterTeamApplications,
  isActiveApplicationStatus,
  summarizeTeamApplications,
  TEAM_APPLICATIONS_METRICS,
};

/** mockApplications override report-seed when ids collide */
export function getMergedApplications(): Application[] {
  const byId = new Map<string, Application>();
  for (const app of reportSeedApplications) {
    byId.set(app.id, app);
  }
  for (const app of mockApplications) {
    byId.set(app.id, app);
  }
  return Array.from(byId.values());
}

export function getApplicationFromCatalog(id: string): Application | undefined {
  return getMergedApplications().find((a) => a.id === id);
}

export function getManagerTeamApplications(teamId?: string | null): Application[] {
  let apps = getMergedApplications().filter(
    (a) => a.status !== ApplicationStatus.DRAFT,
  );

  if (teamId) {
    const bidderIds = new Set(getTeamBidders(teamId).map((b) => b.id));
    apps = apps.filter((a) => bidderIds.has(a.bidderId));
  } else {
    apps = apps.filter((a) => {
      const bidder = getUserById(a.bidderId);
      return bidder?.role === UserRole.BIDDER;
    });
  }

  return apps;
}
