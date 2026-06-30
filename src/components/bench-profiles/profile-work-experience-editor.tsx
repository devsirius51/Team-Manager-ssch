"use client";

import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { WorkMode } from "@/types";
import type {
  ProfileWorkExperience,
  ProfileWorkExperienceInput,
} from "@/types/candidate-profiles";

export interface WorkExperienceFormRow {
  key: string;
  jobTitle: string;
  company: string;
  location: string;
  workMode: WorkMode | "";
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  bulletCount: number;
  bulletHints: string;
}

export function emptyWorkExperienceRow(): WorkExperienceFormRow {
  return {
    key: crypto.randomUUID(),
    jobTitle: "",
    company: "",
    location: "",
    workMode: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    bulletCount: 4,
    bulletHints: "",
  };
}

export function experiencesToFormRows(
  experiences: ProfileWorkExperience[],
): WorkExperienceFormRow[] {
  if (experiences.length === 0) return [emptyWorkExperienceRow()];

  return experiences.map((exp) => ({
    key: exp.id,
    jobTitle: exp.jobTitle,
    company: exp.company,
    location: exp.location ?? "",
    workMode: exp.workMode ?? "",
    startDate: exp.startDate,
    endDate: exp.endDate ?? "",
    isCurrent: exp.isCurrent,
    bulletCount: exp.bulletCount,
    bulletHints: exp.bulletHints,
  }));
}

export function formRowsToExperienceInputs(
  rows: WorkExperienceFormRow[],
): ProfileWorkExperienceInput[] {
  return rows
    .filter((row) => row.jobTitle.trim() || row.company.trim())
    .map((row) => ({
      jobTitle: row.jobTitle,
      company: row.company,
      location: row.location || null,
      workMode: row.workMode || null,
      startDate: row.startDate,
      endDate: row.isCurrent ? null : row.endDate || null,
      isCurrent: row.isCurrent,
      bulletCount: row.bulletCount,
      bulletHints: row.bulletHints,
    }));
}

interface ProfileWorkExperienceEditorProps {
  rows: WorkExperienceFormRow[];
  onChange: (rows: WorkExperienceFormRow[]) => void;
  idPrefix?: string;
}

export function ProfileWorkExperienceEditor({
  rows,
  onChange,
  idPrefix = "work-exp",
}: ProfileWorkExperienceEditorProps) {
  const updateRow = (
    index: number,
    patch: Partial<WorkExperienceFormRow>,
  ) => {
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const moveRow = (index: number, direction: -1 | 1) => {
    const next = index + direction;
    if (next < 0 || next >= rows.length) return;
    const copy = [...rows];
    [copy[index], copy[next]] = [copy[next], copy[index]];
    onChange(copy);
  };

  const removeRow = (index: number) => {
    if (rows.length === 1) {
      onChange([emptyWorkExperienceRow()]);
      return;
    }
    onChange(rows.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-content">Work experience</h3>
        <p className="mt-0.5 text-xs text-content-muted">
          Add company, title, period, and real project facts per role. The resume
          generator turns those into scenario-style bullets and emphasizes ones
          that match each job&apos;s tech stack.
        </p>
      </div>

      {rows.map((row, index) => (
        <div
          key={row.key}
          className="rounded-lg border border-border bg-surface-muted/50 p-4"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-content-subtle">
              Role {index + 1}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                className="rounded p-1 text-content-muted hover:bg-surface-muted hover:text-content"
                onClick={() => moveRow(index, -1)}
                disabled={index === 0}
                aria-label="Move up"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="rounded p-1 text-content-muted hover:bg-surface-muted hover:text-content"
                onClick={() => moveRow(index, 1)}
                disabled={index === rows.length - 1}
                aria-label="Move down"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="rounded p-1 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                onClick={() => removeRow(index)}
                aria-label="Remove role"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                className="mb-1 block text-xs font-medium text-content-muted"
                htmlFor={`${idPrefix}-${index}-company`}
              >
                Company
              </label>
              <input
                id={`${idPrefix}-${index}-company`}
                className="field-input w-full"
                value={row.company}
                onChange={(e) => updateRow(index, { company: e.target.value })}
                placeholder="Acme Corp"
              />
            </div>
            <div>
              <label
                className="mb-1 block text-xs font-medium text-content-muted"
                htmlFor={`${idPrefix}-${index}-title`}
              >
                Role / job title
              </label>
              <input
                id={`${idPrefix}-${index}-title`}
                className="field-input w-full"
                value={row.jobTitle}
                onChange={(e) => updateRow(index, { jobTitle: e.target.value })}
                placeholder="Senior Software Engineer"
              />
            </div>

            <div className="sm:col-span-2">
              <p className="mb-2 text-xs font-medium text-content-muted">Period</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    className="mb-1 block text-xs text-content-subtle"
                    htmlFor={`${idPrefix}-${index}-start`}
                  >
                    From
                  </label>
                  <input
                    id={`${idPrefix}-${index}-start`}
                    className="field-input w-full"
                    value={row.startDate}
                    onChange={(e) => updateRow(index, { startDate: e.target.value })}
                    placeholder="03/2018"
                  />
                </div>
                <div>
                  <label
                    className="mb-1 block text-xs text-content-subtle"
                    htmlFor={`${idPrefix}-${index}-end`}
                  >
                    To
                  </label>
                  <input
                    id={`${idPrefix}-${index}-end`}
                    className="field-input w-full"
                    value={row.endDate}
                    onChange={(e) => updateRow(index, { endDate: e.target.value })}
                    placeholder="06/2023"
                    disabled={row.isCurrent}
                  />
                  <label className="mt-2 flex items-center gap-2 text-xs text-content-muted">
                    <input
                      type="checkbox"
                      checked={row.isCurrent}
                      onChange={(e) =>
                        updateRow(index, {
                          isCurrent: e.target.checked,
                          endDate: e.target.checked ? "" : row.endDate,
                        })
                      }
                    />
                    Current role
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label
                className="mb-1 block text-xs font-medium text-content-muted"
                htmlFor={`${idPrefix}-${index}-work-mode`}
              >
                Work mode
              </label>
              <select
                id={`${idPrefix}-${index}-work-mode`}
                className="field-select w-full"
                value={row.workMode}
                onChange={(e) =>
                  updateRow(index, {
                    workMode: e.target.value as WorkMode | "",
                  })
                }
              >
                <option value="">—</option>
                <option value={WorkMode.REMOTE}>Remote</option>
                <option value={WorkMode.ONSITE}>On-site</option>
                <option value={WorkMode.HYBRID}>Hybrid</option>
              </select>
            </div>
            <div>
              <label
                className="mb-1 block text-xs font-medium text-content-muted"
                htmlFor={`${idPrefix}-${index}-bullets`}
              >
                Bullet points
              </label>
              <input
                id={`${idPrefix}-${index}-bullets`}
                type="number"
                min={1}
                max={8}
                className="field-input w-full"
                value={row.bulletCount}
                onChange={(e) =>
                  updateRow(index, {
                    bulletCount: Math.min(
                      8,
                      Math.max(1, Number(e.target.value) || 4),
                    ),
                  })
                }
              />
            </div>
            <div className="sm:col-span-2">
              <label
                className="mb-1 block text-xs font-medium text-content-muted"
                htmlFor={`${idPrefix}-${index}-location`}
              >
                Location (optional)
              </label>
              <input
                id={`${idPrefix}-${index}-location`}
                className="field-input w-full"
                value={row.location}
                onChange={(e) => updateRow(index, { location: e.target.value })}
                placeholder="Boston, MA"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                className="mb-1 block text-xs font-medium text-content-muted"
                htmlFor={`${idPrefix}-${index}-hints`}
              >
                Real projects &amp; accomplishments
                <span className="ml-1 font-normal text-content-subtle">
                  (optional override)
                </span>
              </label>
              <p className="mb-2 text-xs text-content-subtle">
                Leave blank to auto-generate tailored project stories at resume time
                from each employer&apos;s business and the job posting. Fill this in
                only when you want to lock specific facts for a role.
              </p>
              <textarea
                id={`${idPrefix}-${index}-hints`}
                className="field-input w-full text-sm"
                rows={4}
                value={row.bulletHints}
                onChange={(e) =>
                  updateRow(index, { bulletHints: e.target.value })
                }
                placeholder={"One project per line, e.g.:\nTerraform modules for 12 AWS accounts; cut new-env setup from 3 days to 4 hours\nMigrated 8 custody APIs to .NET 6 on AKS; deploy time dropped 40%\nBuilt GitHub Actions pipeline deploying Helm charts to 3 regions"}
              />
            </div>
          </div>
        </div>
      ))}

      <button
        type="button"
        className="flex items-center gap-1 text-sm font-medium text-brand hover:underline"
        onClick={() => onChange([...rows, emptyWorkExperienceRow()])}
      >
        <Plus className="h-4 w-4" />
        Add role
      </button>
    </div>
  );
}
