import { ProfileStatus, WorkMode } from "@/types";

export interface ProfileWorkExperience {
  id: string;
  jobTitle: string;
  company: string;
  location: string | null;
  workMode: WorkMode | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  bulletCount: number;
  bulletHints: string;
  sortOrder: number;
}

export interface ProfileWorkExperienceInput {
  jobTitle: string;
  company: string;
  location?: string | null;
  workMode?: WorkMode | null;
  startDate: string;
  endDate?: string | null;
  isCurrent?: boolean;
  bulletCount?: number;
  bulletHints?: string;
}

export interface ProfileEducation {
  id: string;
  degree: string;
  institution: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  transcript: string;
  sortOrder: number;
}

export interface ProfileEducationInput {
  degree: string;
  institution: string;
  startDate: string;
  endDate?: string | null;
  isCurrent?: boolean;
  transcript?: string;
}

export interface ProfileProviderOption {
  id: string;
  name: string;
  email: string;
}

export interface CandidateProfileRecord {
  id: string;
  providerId: string;
  providerName: string;
  displayName: string;
  title: string;
  summary: string | null;
  skills: string[];
  status: ProfileStatus;
  portfolioUrl: string | null;
  linkedInUrl: string | null;
  managerNotes: string | null;
  resumeSourceText: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  state: string | null;
  experiences?: ProfileWorkExperience[];
  education?: ProfileEducation[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateCandidateProfileInput {
  providerId?: string;
  displayName: string;
  title: string;
  summary?: string | null;
  skills?: string[];
  status?: ProfileStatus;
  portfolioUrl?: string | null;
  linkedInUrl?: string | null;
  managerNotes?: string | null;
  resumeSourceText?: string | null;
  email?: string | null;
  phone?: string | null;
  city?: string | null;
  state?: string | null;
}

export interface UpdateCandidateProfileInput {
  providerId?: string;
  displayName?: string;
  title?: string;
  summary?: string | null;
  skills?: string[];
  status?: ProfileStatus;
  portfolioUrl?: string | null;
  linkedInUrl?: string | null;
  managerNotes?: string | null;
  resumeSourceText?: string | null;
  email?: string | null;
  phone?: string | null;
  city?: string | null;
  state?: string | null;
}
