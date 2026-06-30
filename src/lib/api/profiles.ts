import { api } from "@/lib/api/client";
import type { Profile } from "@/types";

export function fetchMyAssignedProfiles() {
  return api<Profile[]>("/me/profiles");
}
