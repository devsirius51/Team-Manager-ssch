export interface GenerateResumeInput {
  profileId: string;
  jobDescription: string;
  /** When generating from the job pool, saves JD on a draft application row */
  jobId?: string;
}

export interface GenerateResumeResult {
  companyName: string;
  jobTitle: string;
  /** Visual theme applied — varies by profile + job */
  themeId: string;
  themeLabel: string;
  /** Scoped CSS for in-app preview (includes embedded @font-face) */
  previewCss: string;
  filename: string;
  resumeHtml: string;
  downloadId: string;
  /** Base64-encoded PDF — avoids in-memory cache miss after long generation / dev reload */
  pdfBase64: string;
  tailoringNotes: string;
  rolesWithSynthesizedScenarios: number;
}
