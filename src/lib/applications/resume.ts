import type { ApplicationResume } from "@/types";

export function mapApplicationResume(row: {
  id: string;
  resume_file_name: string | null;
  resume_label: string | null;
  resume_storage_path: string | null;
  job_description_snapshot: string | null;
}): ApplicationResume | undefined {
  if (!row.resume_file_name && !row.resume_storage_path) {
    return undefined;
  }

  return {
    applicationId: row.id,
    fileName: row.resume_file_name ?? "resume.pdf",
    label: row.resume_label ?? row.resume_file_name ?? "Resume",
    hasStoredFile: Boolean(row.resume_storage_path),
    hasJobDescription: Boolean(row.job_description_snapshot),
  };
}
