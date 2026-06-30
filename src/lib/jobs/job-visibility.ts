import { isManagerLike } from "@/lib/auth/scope";
import { UserRole } from "@/types";
import type { JobLinkFilters } from "@/modules/job-links/types";

export interface JobAddedByMeta {
  id: string | null;
  role: UserRole | null;
}

export function isJobVisibleToExternalBidder(
  addedBy: JobAddedByMeta,
  viewerId: string,
): boolean {
  if (!addedBy.id) return true;
  if (addedBy.id === viewerId) return true;
  if (addedBy.role && isManagerLike(addedBy.role)) return true;
  return false;
}

export function matchesLinkSourceFilter(
  addedById: string | null | undefined,
  filters: JobLinkFilters,
  viewerBidderId: string,
): boolean {
  const linkSource = filters.linkSource ?? "all";
  if (linkSource === "all") return true;
  if (linkSource === "mine") return addedById === viewerBidderId;
  if (linkSource === "team") return addedById !== viewerBidderId;
  return true;
}
