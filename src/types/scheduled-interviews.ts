export interface CreateScheduledInterviewInput {
  applicationId: string;
  scheduledAtLocal: string;
  timezone: string;
  durationMinutes?: number;
  recruiterName?: string | null;
  recruiterEmail?: string | null;
  meetingLink?: string | null;
  callerId?: string | null;
}

export interface ScheduledInterviewRecord {
  id: string;
  applicationId: string;
  scheduledAt: string;
  timezone: string;
  durationMinutes: number | null;
  recruiterName: string | null;
  recruiterEmail: string | null;
  meetingLink: string | null;
  callerId: string | null;
  jobTitle: string;
  company: string;
  profileName: string;
  bidderName: string;
}
