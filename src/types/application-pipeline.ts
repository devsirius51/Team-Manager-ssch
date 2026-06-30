import type { ApplicationResume } from "@/types";

export interface PipelineScheduledInterview {
  interviewId: string;
  applicationId: string;
  scheduledAt: string;
  timezone: string;
  durationMinutes: number;
  callerId: string | null;
  callerName: string;
  bidderId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  jobUrl: string;
  profileName: string;
  bidderName: string;
  resumeUsed?: ApplicationResume;
  meetingLink?: string;
  recruiterName?: string;
}

export interface PipelineOfferedApplication {
  applicationId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  jobUrl: string;
  profileName: string;
  bidderName: string;
  resumeUsed?: ApplicationResume;
  offeredAt: string;
}

export interface ApplicationPipelineResponse {
  scheduledInterviews: PipelineScheduledInterview[];
  offeredApplications: PipelineOfferedApplication[];
}
