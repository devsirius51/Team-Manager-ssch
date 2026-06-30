import {
  Application,
  ApplicationStatus,
  AuditEvent,
  Interview,
  InterviewOutcome,
  InterviewStatus,
  InterviewFailedReason,
  InterviewWithdrawnReason,
  JobSource,
  JobSourceType,
  JobStatus,
  Organization,
  Profile,
  ProfileStatus,
  Team,
} from "@/types";
import {
  getJobLinkById,
  mockJobLinks,
} from "@/modules/job-links";
import { reportSeedApplications } from "@/lib/mock/report-seed";

export { mockJobLinks, mockJobLinks as mockJobs };
export { getJobLinkById, getJobLinkById as getJobById };

export const mockProfiles: Profile[] = [
  {
    id: "p-1",
    providerId: "u-provider-1",
    providerName: "Sam Chen",
    displayName: "Sam Chen",
    title: "Senior Full Stack Engineer",
    summary: "10+ years building scalable web apps with React, Node, and AWS.",
    skills: ["React", "Node.js", "TypeScript", "PostgreSQL", "AWS"],
    status: ProfileStatus.ACTIVE,
    portfolioUrl: "https://example.com/sam",
    linkedInUrl: "https://linkedin.com/in/samchen",
    projectCount: 4,
    stats: {
      totalApplications: 28,
      activeApplications: 5,
      interviews: 8,
      wins: 3,
    },
  },
  {
    id: "p-2",
    providerId: "u-provider-2",
    providerName: "Riley Kim",
    displayName: "Riley Kim",
    title: "Staff Backend Engineer",
    summary: "Distributed systems, Go, Kubernetes, high-throughput APIs.",
    skills: ["Go", "Kubernetes", "gRPC", "Redis", "PostgreSQL"],
    status: ProfileStatus.ACTIVE,
    projectCount: 6,
    stats: {
      totalApplications: 19,
      activeApplications: 3,
      interviews: 5,
      wins: 2,
    },
  },
  {
    id: "p-3",
    providerId: "u-provider-3",
    providerName: "Dana Ortiz",
    displayName: "Dana Ortiz",
    title: "Senior DevOps Engineer",
    summary: "CI/CD, Terraform, observability, platform engineering.",
    skills: ["Terraform", "AWS", "Docker", "GitHub Actions", "Datadog"],
    status: ProfileStatus.PAUSED,
    projectCount: 3,
    stats: {
      totalApplications: 12,
      activeApplications: 0,
      interviews: 2,
      wins: 1,
    },
  },
];

export const mockApplications: Application[] = [
  {
    id: "a-1",
    jobId: "j-3",
    profileId: "p-1",
    bidderId: "u-bidder-1",
    bidderName: "Alex Rivera",
    status: ApplicationStatus.INTERVIEW_SCHEDULED,
    jobTitle: "Staff Software Engineer",
    company: "Enterprise Co",
    profileName: "Sam Chen",
    resumeUsed: {
      applicationId: "a-1",
      fileName: "Sam_Chen_Enterprise_Staff_Java.pdf",
      label: "Tailored · Staff / Java & Kafka focus",
      hasStoredFile: false,
      hasJobDescription: false,
    },
    submittedAt: "2026-06-17T11:00:00.000Z",
    updatedAt: "2026-06-19T16:00:00.000Z",
  },
  {
    id: "a-2",
    jobId: "j-2",
    profileId: "p-2",
    bidderId: "u-bidder-1",
    bidderName: "Alex Rivera",
    status: ApplicationStatus.RECRUITER_REPLIED,
    jobTitle: "Full Stack Engineer",
    company: "StartupXYZ",
    profileName: "Riley Kim",
    resumeUsed: {
      applicationId: "a-2",
      fileName: "Riley_Kim_StartupXYZ_FullStack.pdf",
      label: "Tailored · Next.js / Node emphasis",
      hasStoredFile: false,
      hasJobDescription: false,
    },
    submittedAt: "2026-06-18T15:00:00.000Z",
    updatedAt: "2026-06-20T09:30:00.000Z",
  },
  {
    id: "a-3",
    jobId: "j-1",
    profileId: "p-1",
    bidderId: "u-bidder-2",
    bidderName: "Jamie Fox",
    status: ApplicationStatus.SUBMITTED,
    jobTitle: "Senior React Developer",
    company: "TechCorp Inc",
    profileName: "Sam Chen",
    resumeUsed: {
      applicationId: "a-3",
      fileName: "Sam_Chen_TechCorp_Senior_React.pdf",
      label: "Tailored · React / TypeScript lead",
      hasStoredFile: false,
      hasJobDescription: false,
    },
    submittedAt: "2026-06-20T10:00:00.000Z",
    updatedAt: "2026-06-20T10:00:00.000Z",
  },
  {
    id: "a-4",
    jobId: "j-4",
    profileId: "p-3",
    bidderId: "u-bidder-1",
    bidderName: "Alex Rivera",
    status: ApplicationStatus.WON,
    jobTitle: "Site Reliability Engineer",
    company: "CloudScale",
    profileName: "Dana Ortiz",
    resumeUsed: {
      applicationId: "a-4",
      fileName: "Dana_Ortiz_CloudScale_SRE.pdf",
      label: "Tailored · SRE / Terraform & AWS",
      hasStoredFile: false,
      hasJobDescription: false,
    },
    submittedAt: "2026-06-10T12:00:00.000Z",
    updatedAt: "2026-06-15T14:00:00.000Z",
    offeredAt: "2026-06-15T14:00:00.000Z",
  },
  {
    id: "a-5",
    jobId: "j-1",
    profileId: "p-2",
    bidderId: "u-bidder-1",
    bidderName: "Alex Rivera",
    status: ApplicationStatus.INTERVIEW_SCHEDULED,
    jobTitle: "Senior React Developer",
    company: "TechCorp Inc",
    profileName: "Riley Kim",
    resumeUsed: {
      applicationId: "a-5",
      fileName: "Riley_Kim_TechCorp_React.pdf",
      label: "Tailored · Frontend architecture focus",
      hasStoredFile: false,
      hasJobDescription: false,
    },
    submittedAt: "2026-06-19T09:00:00.000Z",
    updatedAt: "2026-06-20T11:00:00.000Z",
  },
];

export const mockInterviews: Interview[] = [
  {
    id: "i-1",
    applicationId: "a-1",
    callerId: "u-caller-1",
    callerName: "Jordan Lee",
    jobTitle: "Staff Software Engineer",
    company: "Enterprise Co",
    profileName: "Sam Chen",
    status: InterviewStatus.SCHEDULED,
    outcome: InterviewOutcome.PENDING,
    scheduledAt: "2026-06-21T21:00:00.000Z",
    timezone: "America/New_York",
    meetingLink: "https://meet.example.com/abc",
    recruiterName: "Jane Smith",
  },
  {
    id: "i-2",
    applicationId: "a-2",
    callerId: "u-caller-1",
    callerName: "Jordan Lee",
    jobTitle: "Full Stack Engineer",
    company: "StartupXYZ",
    profileName: "Riley Kim",
    status: InterviewStatus.COMPLETED,
    outcome: InterviewOutcome.NEXT_ROUND,
    scheduledAt: "2026-06-20T14:00:00.000Z",
    timezone: "America/New_York",
    recordingUrl: "https://www.youtube.com/watch?v=startupxyz-fs-0620",
    recruiterName: "Mike Johnson",
  },
  {
    id: "i-3",
    applicationId: "a-4",
    callerId: "u-caller-2",
    callerName: "Chris Park",
    jobTitle: "Site Reliability Engineer",
    company: "CloudScale",
    profileName: "Dana Ortiz",
    status: InterviewStatus.COMPLETED,
    outcome: InterviewOutcome.PASSED,
    scheduledAt: "2026-06-12T16:00:00.000Z",
    timezone: "America/Los_Angeles",
  },
  {
    id: "i-4",
    applicationId: "a-5",
    callerId: "u-caller-1",
    callerName: "Jordan Lee",
    jobTitle: "Senior React Developer",
    company: "TechCorp Inc",
    profileName: "Riley Kim",
    status: InterviewStatus.SCHEDULED,
    outcome: InterviewOutcome.PENDING,
    scheduledAt: "2026-06-22T15:00:00.000Z",
    timezone: "America/New_York",
    meetingLink: "https://meet.example.com/techcorp",
    recruiterName: "Pat Lee",
  },
  {
    id: "i-5",
    applicationId: "a-3",
    callerId: "u-caller-2",
    callerName: "Chris Park",
    jobTitle: "Senior React Developer",
    company: "TechCorp Inc",
    profileName: "Sam Chen",
    status: InterviewStatus.COMPLETED,
    outcome: InterviewOutcome.FAILED,
    outcomeReason: InterviewFailedReason.TECHNICAL_GAP,
    outcomeReasonNote: "Struggled on system design questions for distributed caching.",
    scheduledAt: "2026-06-05T19:00:00.000Z",
    timezone: "America/New_York",
    recordingUrl: "https://www.youtube.com/watch?v=techcorp-react-i5",
    recruiterName: "Alex Nguyen",
  },
  {
    id: "i-6",
    applicationId: "a-3",
    callerId: "u-caller-1",
    callerName: "Jordan Lee",
    jobTitle: "Senior React Developer",
    company: "TechCorp Inc",
    profileName: "Sam Chen",
    status: InterviewStatus.CANCELLED,
    outcome: InterviewOutcome.WITHDRAWN,
    outcomeReason: InterviewWithdrawnReason.ACCEPTED_OTHER_OFFER,
    outcomeReasonNote: "Candidate accepted a full-time offer elsewhere before the screen.",
    scheduledAt: "2026-05-28T17:00:00.000Z",
    timezone: "America/New_York",
  },
  {
    id: "i-7",
    applicationId: "a-2",
    jobTitle: "Full Stack Engineer",
    company: "StartupXYZ",
    profileName: "Riley Kim",
    status: InterviewStatus.SCHEDULED,
    outcome: InterviewOutcome.PENDING,
    scheduledAt: "2026-06-23T16:00:00.000Z",
    timezone: "America/New_York",
    meetingLink: "https://meet.example.com/startupxyz",
    recruiterName: "Mike Johnson",
  },
];

export const mockTeams: Team[] = [
  {
    id: "team-1",
    name: "Alpha Team",
    managerName: "Morgan Patel",
    memberCount: 8,
  },
  {
    id: "team-2",
    name: "Beta Team",
    managerName: "Morgan Patel",
    memberCount: 6,
  },
];

export const mockJobSources: JobSource[] = [
  {
    id: "js-1",
    type: JobSourceType.LINKEDIN,
    name: "LinkedIn Scraper",
    enabled: true,
    lastRunAt: "2026-06-21T06:00:00.000Z",
    jobsFound: 142,
  },
  {
    id: "js-2",
    type: JobSourceType.JOBLIGHT,
    name: "Joblight Scraper",
    enabled: true,
    lastRunAt: "2026-06-21T06:15:00.000Z",
    jobsFound: 87,
  },
];

export const mockAuditEvents: AuditEvent[] = [
  {
    id: "ae-1",
    actorName: "Morgan Patel",
    action: "status_change",
    entityType: "application",
    entityId: "a-1",
    createdAt: "2026-06-19T16:00:00.000Z",
  },
  {
    id: "ae-2",
    actorName: "Taylor Brooks",
    action: "assign",
    entityType: "profile",
    entityId: "p-1",
    createdAt: "2026-06-18T10:00:00.000Z",
  },
];

export const mockOrganizations: Organization[] = [
  {
    id: "org-1",
    name: "Acme Agency",
    slug: "acme",
    userCount: 24,
  },
  {
    id: "org-2",
    name: "Northstar Staffing",
    slug: "northstar",
    userCount: 12,
  },
];

export function getInterviewsForApplication(applicationId: string) {
  const interviews =
    typeof window !== "undefined"
      ? (
          require("@/lib/mock/assignments-store") as typeof import("@/lib/mock/assignments-store")
        ).getMergedInterviews()
      : mockInterviews;
  return interviews.filter((i) => i.applicationId === applicationId);
}

export function getPrimaryInterviewForApplication(applicationId: string) {
  const interviews = getInterviewsForApplication(applicationId);
  return (
    interviews.find((i) => i.status === InterviewStatus.SCHEDULED) ??
    interviews[0]
  );
}

export function getApplicationById(id: string) {
  return (
    mockApplications.find((a) => a.id === id) ??
    reportSeedApplications.find((a) => a.id === id)
  );
}

export function getInterviewById(id: string) {
  const interviews =
    typeof window !== "undefined"
      ? (
          require("@/lib/mock/assignments-store") as typeof import("@/lib/mock/assignments-store")
        ).getMergedInterviews()
      : mockInterviews;
  return interviews.find((i) => i.id === id);
}

export function getJobUrlForInterview(interview: Interview): string | undefined {
  const app = getApplicationById(interview.applicationId);
  if (!app) return undefined;
  return getJobLinkById(app.jobId)?.url;
}

export function getProfileById(id: string) {
  return mockProfiles.find((p) => p.id === id);
}
