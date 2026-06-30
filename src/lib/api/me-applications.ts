import { api } from "@/lib/api/client";
import type { TeamApplicationRow } from "@/types/team-applications";

export function fetchMyApplications() {
  return api<{ applications: TeamApplicationRow[] }>("/me/applications");
}
