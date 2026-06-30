import { api } from "@/lib/api/client";
import type { ApplicationPipelineResponse } from "@/types/application-pipeline";

export function fetchApplicationPipeline(teamId: string | null) {
  const query = teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";
  return api<ApplicationPipelineResponse>(`/applications/pipeline${query}`);
}
