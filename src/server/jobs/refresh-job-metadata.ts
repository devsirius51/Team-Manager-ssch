import type { SupabaseClient } from "@supabase/supabase-js";
import { extractJobMetadataFromDescription } from "@/server/jobs/extract-job-metadata";

export async function refreshJobMetadataFromDescription(
  supabase: SupabaseClient,
  jobId: string,
  jobDescription: string,
): Promise<void> {
  const trimmed = jobDescription.trim();
  if (!trimmed) return;

  try {
    const extracted = await extractJobMetadataFromDescription(trimmed);
    const updates: { title?: string; company?: string; description?: string } = {
      description: trimmed,
    };

    if (extracted.title) {
      updates.title = extracted.title;
    }
    if (extracted.company) {
      updates.company = extracted.company;
    }

    const { error } = await supabase.from("jobs").update(updates).eq("id", jobId);
    if (error) {
      console.error("Failed to update job metadata:", error.message);
    }
  } catch (error) {
    console.error(
      "Job metadata extraction failed:",
      error instanceof Error ? error.message : error,
    );
  }
}
