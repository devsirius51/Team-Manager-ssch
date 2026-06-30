export enum UserRole {
  SUPER_ADMIN = "super_admin",
  ADMIN = "admin",
  MANAGER = "manager",
  BIDDER = "bidder",
  CALLER = "caller",
  PROFILE_PROVIDER = "profile_provider",
}

export enum UserStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
}

export enum BidderType {
  INTERNAL = "internal",
  EXTERNAL = "external",
}

export enum ProfileStatus {
  ACTIVE = "active",
  PAUSED = "paused",
  ARCHIVED = "archived",
}

export enum JobStatus {
  NEW = "new",
  AVAILABLE = "available",
  CLAIMED = "claimed",
  APPLIED = "applied",
  CLOSED = "closed",
  EXPIRED = "expired",
}

export enum JobSourceType {
  LINKEDIN = "linkedin",
  JOBLIGHT = "joblight",
  MANUAL = "manual",
}

export enum WorkMode {
  REMOTE = "remote",
  ONSITE = "onsite",
  HYBRID = "hybrid",
}

export enum EmploymentType {
  FULL_TIME = "full_time",
  CONTRACT = "contract",
  PART_TIME = "part_time",
}

/** Why the agency is not applying to this job link (null = eligible remote job) */
export enum NotApplyingReason {
  ONSITE = "onsite",
  HYBRID = "hybrid",
  EXPIRED = "expired",
  ALREADY_APPLIED = "already_applied",
  NO_MATCHING_PROFILE = "no_matching_profile",
}

export enum ApplicationStatus {
  DRAFT = "draft",
  SUBMITTED = "submitted",
  RECRUITER_REPLIED = "recruiter_replied",
  INTERVIEW_SCHEDULED = "interview_scheduled",
  INTERVIEW_DONE = "interview_done",
  WON = "won",
  LOST = "lost",
  WITHDRAWN = "withdrawn",
}

export enum InterviewStatus {
  SCHEDULED = "scheduled",
  COMPLETED = "completed",
  CANCELLED = "cancelled",
  NO_SHOW = "no_show",
}

export enum InterviewOutcome {
  PENDING = "pending",
  PASSED = "passed",
  FAILED = "failed",
  NEXT_ROUND = "next_round",
  WITHDRAWN = "withdrawn",
}

export enum InterviewFailedReason {
  TECHNICAL_GAP = "technical_gap",
  EXPERIENCE_MISMATCH = "experience_mismatch",
  COMMUNICATION = "communication",
  CULTURE_FIT = "culture_fit",
  OTHER = "other",
}

export enum InterviewWithdrawnReason {
  CANDIDATE_WITHDREW = "candidate_withdrew",
  ACCEPTED_OTHER_OFFER = "accepted_other_offer",
  ROLE_FILLED = "role_filled",
  SCHEDULING_CONFLICT = "scheduling_conflict",
  AGENCY_DECISION = "agency_decision",
  OTHER = "other",
}

export type InterviewOutcomeReason =
  | InterviewFailedReason
  | InterviewWithdrawnReason;

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  status: UserStatus;
  teamId: string | null;
  teamName?: string;
  /** Populated for callers — contact & profile details */
  phone?: string | null;
  country?: string | null;
  timezone?: string | null;
  linkedinUrl?: string | null;
  mainSkills?: string[];
  yearsExperience?: number | null;
  managerNotes?: string | null;
  /** Bidders only — internal staff vs external contractor */
  bidderType?: BidderType;
  /** External bidders — flat USD rate per applied job */
  ratePerBid?: number | null;
  /** External bidders — Telegram contact handle */
  telegramUsername?: string | null;
}

export interface CallerMemberInput {
  phone?: string | null;
  country?: string | null;
  timezone?: string | null;
  linkedinUrl?: string | null;
  mainSkills?: string[];
  yearsExperience?: number | null;
  managerNotes?: string | null;
}

export interface BidderMemberInput {
  bidderType?: BidderType;
  ratePerBid?: number | null;
  telegramUsername?: string | null;
}

export interface Profile {
  id: string;
  providerId: string;
  providerName: string;
  displayName: string;
  title: string;
  summary: string;
  skills: string[];
  status: ProfileStatus;
  portfolioUrl?: string;
  linkedInUrl?: string;
  projectCount: number;
  stats: {
    totalApplications: number;
    activeApplications: number;
    interviews: number;
    wins: number;
  };
}

/** @deprecated Use JobLink from @/modules/job-links */
export interface Job {
  id: string;
  sourceType: JobSourceType;
  url: string;
  role: string;
  company: string;
  location: string;
  description: string;
  tags: string[];
  status: JobStatus;
  postedAt: string;
  scrapedAt: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experienceLevel?: string;
  salaryRange?: string;
  claimedByName?: string;
}

export interface ApplicationResume {
  fileName: string;
  /** Job-specific resume variant label */
  label: string;
  applicationId: string;
  hasStoredFile: boolean;
  hasJobDescription: boolean;
}

export interface Application {
  id: string;
  jobId: string;
  profileId: string;
  bidderId: string;
  bidderName: string;
  status: ApplicationStatus;
  jobTitle: string;
  company: string;
  profileName: string;
  /** Tailored resume file used for this application */
  resumeUsed?: ApplicationResume;
  submittedAt: string;
  updatedAt: string;
  /** When the offer was recorded (WON applications) */
  offeredAt?: string;
}

export interface Interview {
  id: string;
  applicationId: string;
  callerId?: string;
  callerName?: string;
  jobTitle: string;
  company: string;
  profileName: string;
  status: InterviewStatus;
  outcome: InterviewOutcome;
  /** Required when outcome is failed or withdrawn */
  outcomeReason?: InterviewOutcomeReason;
  outcomeReasonNote?: string;
  scheduledAt: string;
  timezone: string;
  meetingLink?: string;
  /** YouTube (or other) link to the caller's uploaded call recording */
  recordingUrl?: string;
  recruiterName?: string;
}

export interface Team {
  id: string;
  name: string;
  managerName: string;
  memberCount: number;
}

export interface JobSource {
  id: string;
  type: JobSourceType;
  name: string;
  enabled: boolean;
  lastRunAt: string | null;
  jobsFound: number;
}

export interface AuditEvent {
  id: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  userCount: number;
}
