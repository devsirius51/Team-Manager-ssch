"use client";

import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import type {
  ProfileEducation,
  ProfileEducationInput,
} from "@/types/candidate-profiles";

export interface EducationFormRow {
  key: string;
  degree: string;
  institution: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  transcript: string;
}

export function emptyEducationRow(): EducationFormRow {
  return {
    key: crypto.randomUUID(),
    degree: "",
    institution: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    transcript: "",
  };
}

export function educationToFormRows(
  education: ProfileEducation[],
): EducationFormRow[] {
  if (education.length === 0) return [emptyEducationRow()];

  return education.map((entry) => ({
    key: entry.id,
    degree: entry.degree,
    institution: entry.institution,
    startDate: entry.startDate,
    endDate: entry.endDate ?? "",
    isCurrent: entry.isCurrent,
    transcript: entry.transcript,
  }));
}

export function formRowsToEducationInputs(
  rows: EducationFormRow[],
): ProfileEducationInput[] {
  return rows
    .filter((row) => row.degree.trim() || row.institution.trim())
    .map((row) => ({
      degree: row.degree,
      institution: row.institution,
      startDate: row.startDate,
      endDate: row.isCurrent ? null : row.endDate || null,
      isCurrent: row.isCurrent,
      transcript: row.transcript,
    }));
}

interface ProfileEducationEditorProps {
  rows: EducationFormRow[];
  onChange: (rows: EducationFormRow[]) => void;
  idPrefix?: string;
}

export function ProfileEducationEditor({
  rows,
  onChange,
  idPrefix = "education",
}: ProfileEducationEditorProps) {
  const updateRow = (index: number, patch: Partial<EducationFormRow>) => {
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
      onChange([emptyEducationRow()]);
      return;
    }
    onChange(rows.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-content">Education</h3>
        <p className="mt-0.5 text-xs text-content-muted">
          Add degree, school, duration, and transcript details. The resume
          generator uses this for the Education section.
        </p>
      </div>

      {rows.map((row, index) => (
        <div
          key={row.key}
          className="rounded-lg border border-border bg-surface-muted/50 p-4"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-content-subtle">
              Entry {index + 1}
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
                aria-label="Remove entry"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                className="mb-1 block text-xs font-medium text-content-muted"
                htmlFor={`${idPrefix}-${index}-degree`}
              >
                Degree
              </label>
              <input
                id={`${idPrefix}-${index}-degree`}
                className="field-input w-full"
                value={row.degree}
                onChange={(e) => updateRow(index, { degree: e.target.value })}
                placeholder="B.S. Computer Science"
              />
            </div>
            <div>
              <label
                className="mb-1 block text-xs font-medium text-content-muted"
                htmlFor={`${idPrefix}-${index}-institution`}
              >
                Institution
              </label>
              <input
                id={`${idPrefix}-${index}-institution`}
                className="field-input w-full"
                value={row.institution}
                onChange={(e) =>
                  updateRow(index, { institution: e.target.value })
                }
                placeholder="University of Example"
              />
            </div>

            <div className="sm:col-span-2">
              <p className="mb-2 text-xs font-medium text-content-muted">
                Duration
              </p>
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
                    onChange={(e) =>
                      updateRow(index, { startDate: e.target.value })
                    }
                    placeholder="09/2014"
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
                    onChange={(e) =>
                      updateRow(index, { endDate: e.target.value })
                    }
                    placeholder="05/2018"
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
                    In progress
                  </label>
                </div>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label
                className="mb-1 block text-xs font-medium text-content-muted"
                htmlFor={`${idPrefix}-${index}-transcript`}
              >
                Transcript
              </label>
              <textarea
                id={`${idPrefix}-${index}-transcript`}
                className="field-input w-full text-sm"
                rows={4}
                value={row.transcript}
                onChange={(e) =>
                  updateRow(index, { transcript: e.target.value })
                }
                placeholder="GPA, honors, relevant coursework, thesis topic…"
              />
            </div>
          </div>
        </div>
      ))}

      <button
        type="button"
        className="flex items-center gap-1 text-sm font-medium text-brand hover:underline"
        onClick={() => onChange([...rows, emptyEducationRow()])}
      >
        <Plus className="h-4 w-4" />
        Add education
      </button>
    </div>
  );
}
