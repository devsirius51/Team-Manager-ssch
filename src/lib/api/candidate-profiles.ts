import { api } from "@/lib/api/client";
import type {
  CandidateProfileRecord,
  CreateCandidateProfileInput,
  ProfileEducation,
  ProfileEducationInput,
  ProfileProviderOption,
  ProfileWorkExperience,
  ProfileWorkExperienceInput,
  UpdateCandidateProfileInput,
} from "@/types/candidate-profiles";

export function fetchCandidateProfiles() {
  return api<{
    profiles: CandidateProfileRecord[];
    providers: ProfileProviderOption[];
  }>("/candidate-profiles");
}

export function fetchCandidateProfile(profileId: string) {
  return api<{
    profile: CandidateProfileRecord & {
      experiences: ProfileWorkExperience[];
      education: ProfileEducation[];
    };
  }>(`/candidate-profiles/${profileId}`);
}

export function createCandidateProfile(input: CreateCandidateProfileInput) {
  return api<{ profile: CandidateProfileRecord }>("/candidate-profiles", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateCandidateProfile(
  profileId: string,
  input: UpdateCandidateProfileInput,
) {
  return api<{ profile: CandidateProfileRecord }>(`/candidate-profiles/${profileId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteCandidateProfile(profileId: string) {
  return api<{ ok: true }>(`/candidate-profiles/${profileId}`, {
    method: "DELETE",
  });
}

export function replaceProfileExperiences(
  profileId: string,
  experiences: ProfileWorkExperienceInput[],
) {
  return api<{ experiences: ProfileWorkExperience[] }>(
    `/candidate-profiles/${profileId}/experiences`,
    {
      method: "PUT",
      body: JSON.stringify({ experiences }),
    },
  );
}

export function replaceProfileEducation(
  profileId: string,
  education: ProfileEducationInput[],
) {
  return api<{ education: ProfileEducation[] }>(
    `/candidate-profiles/${profileId}/education`,
    {
      method: "PUT",
      body: JSON.stringify({ education }),
    },
  );
}
