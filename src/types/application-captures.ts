export type ApplicationCaptureType = "pre_submit" | "confirmation" | "step";

export interface ApplicationCaptureRecord {
  id: string;
  jobId: string;
  candidateProfileId: string;
  applicationId: string | null;
  pageUrl: string;
  pageTitle: string | null;
  captureType: ApplicationCaptureType;
  fileName: string;
  mimeType: string;
  capturedAt: string;
  createdAt: string;
}

export interface CreateApplicationCaptureResult {
  capture: ApplicationCaptureRecord;
}

export interface ApplicationCaptureListItem extends ApplicationCaptureRecord {
  jobTitle: string;
  company: string;
  profileName: string;
  bidderName?: string;
}
