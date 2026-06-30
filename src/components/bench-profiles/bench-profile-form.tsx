"use client";

import { ProfileStatus } from "@/types";
import type {
  CandidateProfileRecord,
  ProfileProviderOption,
} from "@/types/candidate-profiles";
import {
  emptyWorkExperienceRow,
  experiencesToFormRows,
  formRowsToExperienceInputs,
  ProfileWorkExperienceEditor,
  type WorkExperienceFormRow,
} from "@/components/bench-profiles/profile-work-experience-editor";
import {
  educationToFormRows,
  emptyEducationRow,
  formRowsToEducationInputs,
  ProfileEducationEditor,
  type EducationFormRow,
} from "@/components/bench-profiles/profile-education-editor";

export type { WorkExperienceFormRow, EducationFormRow };
export { formRowsToExperienceInputs, formRowsToEducationInputs };

export interface BenchProfileFormValues {
  providerId: string;
  displayName: string;
  title: string;
  summary: string;
  skillsText: string;
  status: ProfileStatus;
  portfolioUrl: string;
  linkedInUrl: string;
  managerNotes: string;
  resumeSourceText: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  experiences: WorkExperienceFormRow[];
  education: EducationFormRow[];
}

export function emptyBenchProfileForm(
  providers: ProfileProviderOption[],
): BenchProfileFormValues {
  return {
    providerId: providers[0]?.id ?? "",
    displayName: "",
    title: "",
    summary: "",
    skillsText: "",
    status: ProfileStatus.ACTIVE,
    portfolioUrl: "",
    linkedInUrl: "",
    managerNotes: "",
    resumeSourceText: "",
    email: "",
    phone: "",
    city: "",
    state: "",
    experiences: [emptyWorkExperienceRow()],
    education: [emptyEducationRow()],
  };
}

export function benchProfileToForm(
  profile: CandidateProfileRecord,
): BenchProfileFormValues {
  return {
    providerId: profile.providerId,
    displayName: profile.displayName,
    title: profile.title,
    summary: profile.summary ?? "",
    skillsText: profile.skills.join(", "),
    status: profile.status,
    portfolioUrl: profile.portfolioUrl ?? "",
    linkedInUrl: profile.linkedInUrl ?? "",
    managerNotes: profile.managerNotes ?? "",
    resumeSourceText: profile.resumeSourceText ?? "",
    email: profile.email ?? "",
    phone: profile.phone ?? "",
    city: profile.city ?? "",
    state: profile.state ?? "",
    experiences: experiencesToFormRows(profile.experiences ?? []),
    education: educationToFormRows(profile.education ?? []),
  };
}

export function parseSkillsText(skillsText: string): string[] {
  return skillsText
    .split(/[,;\n]/)
    .map((skill) => skill.trim())
    .filter(Boolean);
}

export function formToPayload(
  values: BenchProfileFormValues,
  options?: { forCreate?: boolean },
) {
  const payload = {
    providerId: values.providerId || undefined,
    displayName: values.displayName,
    title: values.title,
    summary: values.summary || null,
    skills: parseSkillsText(values.skillsText),
    status: values.status,
    portfolioUrl: values.portfolioUrl || null,
    linkedInUrl: values.linkedInUrl || null,
    managerNotes: values.managerNotes || null,
    resumeSourceText: values.resumeSourceText || null,
    email: values.email || null,
    phone: values.phone || null,
    city: values.city || null,
    state: values.state || null,
  };

  if (options?.forCreate) {
    return {
      displayName: payload.displayName,
      title: payload.title,
      summary: payload.summary,
      skills: payload.skills,
      status: payload.status,
      linkedInUrl: payload.linkedInUrl,
      managerNotes: payload.managerNotes,
    };
  }

  return payload;
}

interface BenchProfileFormProps {
  values: BenchProfileFormValues;
  providers: ProfileProviderOption[];
  onChange: (values: BenchProfileFormValues) => void;
  idPrefix?: string;
  variant?: "create" | "edit";
}

export function BenchProfileForm({
  values,
  providers,
  onChange,
  idPrefix = "bench-profile",
  variant = "edit",
}: BenchProfileFormProps) {
  const set = <K extends keyof BenchProfileFormValues>(
    key: K,
    value: BenchProfileFormValues[K],
  ) => {
    onChange({ ...values, [key]: value });
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {variant === "edit" ? (
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-content-muted" htmlFor={`${idPrefix}-provider`}>
              Profile provider
            </label>
            <select
              id={`${idPrefix}-provider`}
              className="field-select w-full"
              value={values.providerId}
              onChange={(event) => set("providerId", event.target.value)}
              required
            >
              {providers.length === 0 ? (
                <option value="">No profile providers — add one in Members first</option>
              ) : (
                providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.name} ({provider.email})
                  </option>
                ))
              )}
            </select>
          </div>
        ) : null}

        <div>
          <label className="mb-1 block text-xs font-medium text-content-muted" htmlFor={`${idPrefix}-display-name`}>
            Display name
          </label>
          <input
            id={`${idPrefix}-display-name`}
            className="field-input w-full"
            value={values.displayName}
            onChange={(event) => set("displayName", event.target.value)}
            required
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-content-muted" htmlFor={`${idPrefix}-title`}>
            Headline title
          </label>
          <input
            id={`${idPrefix}-title`}
            className="field-input w-full"
            value={values.title}
            onChange={(event) => set("title", event.target.value)}
            placeholder="Senior Software Engineer"
            required
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-content-muted" htmlFor={`${idPrefix}-summary`}>
            Summary
          </label>
          <textarea
            id={`${idPrefix}-summary`}
            className="field-input w-full"
            rows={2}
            value={values.summary}
            onChange={(event) => set("summary", event.target.value)}
            placeholder="Short bio used on the resume"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-content-muted" htmlFor={`${idPrefix}-skills`}>
            Skills
          </label>
          <input
            id={`${idPrefix}-skills`}
            className="field-input w-full"
            placeholder="React, TypeScript, Node.js"
            value={values.skillsText}
            onChange={(event) => set("skillsText", event.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-content-muted" htmlFor={`${idPrefix}-status`}>
            Status
          </label>
          <select
            id={`${idPrefix}-status`}
            className="field-select w-full"
            value={values.status}
            onChange={(event) => set("status", event.target.value as ProfileStatus)}
          >
            <option value={ProfileStatus.ACTIVE}>Active</option>
            <option value={ProfileStatus.PAUSED}>Paused</option>
            <option value={ProfileStatus.ARCHIVED}>Archived</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-content-muted" htmlFor={`${idPrefix}-linkedin`}>
            LinkedIn URL
          </label>
          <input
            id={`${idPrefix}-linkedin`}
            type="url"
            className="field-input w-full"
            value={values.linkedInUrl}
            onChange={(event) => set("linkedInUrl", event.target.value)}
          />
        </div>

        {variant === "edit" ? (
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-content-muted" htmlFor={`${idPrefix}-portfolio`}>
              Portfolio URL
            </label>
            <input
              id={`${idPrefix}-portfolio`}
              type="url"
              className="field-input w-full"
              value={values.portfolioUrl}
              onChange={(event) => set("portfolioUrl", event.target.value)}
            />
          </div>
        ) : null}

        <div>
          <label className="mb-1 block text-xs font-medium text-content-muted" htmlFor={`${idPrefix}-email`}>
            Email (resume header)
          </label>
          <input
            id={`${idPrefix}-email`}
            type="email"
            className="field-input w-full"
            value={values.email}
            onChange={(event) => set("email", event.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-content-muted" htmlFor={`${idPrefix}-phone`}>
            Phone (resume header)
          </label>
          <input
            id={`${idPrefix}-phone`}
            className="field-input w-full"
            value={values.phone}
            onChange={(event) => set("phone", event.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-content-muted" htmlFor={`${idPrefix}-city`}>
            City
          </label>
          <input
            id={`${idPrefix}-city`}
            className="field-input w-full"
            value={values.city}
            onChange={(event) => set("city", event.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-content-muted" htmlFor={`${idPrefix}-state`}>
            State
          </label>
          <input
            id={`${idPrefix}-state`}
            className="field-input w-full"
            value={values.state}
            onChange={(event) => set("state", event.target.value)}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-content-muted" htmlFor={`${idPrefix}-resume-source`}>
            Extra resume background (optional)
          </label>
          <textarea
            id={`${idPrefix}-resume-source`}
            className="field-input w-full font-mono text-sm"
            rows={3}
            value={values.resumeSourceText}
            onChange={(event) => set("resumeSourceText", event.target.value)}
            placeholder="Certifications, side projects — optional. Work history and education are set below."
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-content-muted" htmlFor={`${idPrefix}-notes`}>
            Manager notes
          </label>
          <textarea
            id={`${idPrefix}-notes`}
            className="field-input w-full"
            rows={2}
            value={values.managerNotes}
            onChange={(event) => set("managerNotes", event.target.value)}
            placeholder="Scheduling constraints, role preferences…"
          />
        </div>
      </div>

      <ProfileWorkExperienceEditor
        rows={values.experiences}
        onChange={(experiences) => set("experiences", experiences)}
        idPrefix={`${idPrefix}-exp`}
      />

      <ProfileEducationEditor
        rows={values.education}
        onChange={(education) => set("education", education)}
        idPrefix={`${idPrefix}-edu`}
      />
    </div>
  );
}
