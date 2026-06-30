"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  countValidSpreadsheetRows,
  createEmptySpreadsheetRow,
  createEmptySpreadsheetRows,
  parseBulkJobLinkText,
  parseSpreadsheetPaste,
  todayDateInputValue,
  type JobLinkSpreadsheetRow,
} from "@/lib/jobs/job-link-utils";
import { cn } from "@/lib/utils";

interface JobLinkSpreadsheetProps {
  skills: string[];
  skill: string;
  onSkillChange: (skill: string) => void;
  submitting?: boolean;
  error?: string;
  onCancel: () => void;
  onSubmit: (rows: JobLinkSpreadsheetRow[]) => void;
}

const INITIAL_ROW_COUNT = 12;

function padRows(parsed: JobLinkSpreadsheetRow[]): JobLinkSpreadsheetRow[] {
  if (parsed.length >= INITIAL_ROW_COUNT) return parsed;
  return [...parsed, ...createEmptySpreadsheetRows(INITIAL_ROW_COUNT - parsed.length)];
}

function mergeParsedIntoRows(
  current: JobLinkSpreadsheetRow[],
  parsed: JobLinkSpreadsheetRow[],
): { rows: JobLinkSpreadsheetRow[]; added: number } {
  const seen = new Set<string>();
  const merged: JobLinkSpreadsheetRow[] = [];

  for (const row of current) {
    const url = row.url.trim();
    if (!url) continue;
    const key = url.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(row);
  }

  let added = 0;
  for (const row of parsed) {
    const key = row.url.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(row);
    added += 1;
  }

  return { rows: padRows(merged), added };
}

export function JobLinkSpreadsheet({
  skills,
  skill,
  onSkillChange,
  submitting = false,
  error,
  onCancel,
  onSubmit,
}: JobLinkSpreadsheetProps) {
  const [rows, setRows] = useState<JobLinkSpreadsheetRow[]>(() =>
    createEmptySpreadsheetRows(INITIAL_ROW_COUNT),
  );
  const [bulkText, setBulkText] = useState("");
  const [bulkMessage, setBulkMessage] = useState<string | null>(null);

  const validCount = useMemo(() => countValidSpreadsheetRows(rows), [rows]);
  const bulkPreviewCount = useMemo(
    () => parseBulkJobLinkText(bulkText).length,
    [bulkText],
  );

  const applyBulkParse = () => {
    const parsed = parseBulkJobLinkText(bulkText);
    if (parsed.length === 0) {
      setBulkMessage("No valid http(s) links found. Check the text above and try again.");
      return;
    }

    const { rows: nextRows, added } = mergeParsedIntoRows(rows, parsed);
    if (added === 0) {
      setBulkMessage("All links in the box are already in the spreadsheet.");
      return;
    }

    setRows(nextRows);
    setBulkMessage(
      `${added} link${added === 1 ? "" : "s"} added to the spreadsheet below.`,
    );
  };

  const readClipboardText = (event: React.ClipboardEvent) =>
    event.clipboardData.getData("text/plain") ||
    event.clipboardData.getData("text");

  const updateRow = (index: number, patch: Partial<JobLinkSpreadsheetRow>) => {
    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, ...patch } : row,
      ),
    );
  };

  const addRows = (count: number) => {
    setRows((current) => [
      ...current,
      ...Array.from({ length: count }, () => createEmptySpreadsheetRow()),
    ]);
  };

  const removeRow = (index: number) => {
    setRows((current) => {
      if (current.length <= 1) {
        return [createEmptySpreadsheetRow()];
      }
      return current.filter((_, rowIndex) => rowIndex !== index);
    });
  };

  const handlePaste = (
    event: React.ClipboardEvent<HTMLInputElement>,
    rowIndex: number,
  ) => {
    const text = readClipboardText(event);
    if (!text.trim()) return;
    if (!/\r|\n|\t/.test(text)) return;

    event.preventDefault();
    setRows((current) => parseSpreadsheetPaste(text, rowIndex, current));
    setBulkMessage(null);
  };

  const fillTodayForEmptyDates = () => {
    const today = todayDateInputValue();
    setRows((current) =>
      current.map((row) => ({
        ...row,
        date: row.date || (row.url.trim() ? today : row.date),
      })),
    );
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!skill.trim()) return;
    onSubmit(rows);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="field-label" htmlFor="job-import-skill">
          Skill / tech stack
        </label>
        <p className="mb-2 text-xs text-content-muted">
          Choose the skill these links target. The same URL can be added again under another
          skill later — it will be tagged for both (e.g. C# and AWS).
        </p>
        <select
          id="job-import-skill"
          className="field-select w-full max-w-sm"
          value={skill}
          onChange={(event) => onSkillChange(event.target.value)}
          required
        >
          <option value="">Select a skill…</option>
          {skills.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-lg border border-border bg-surface-muted/30 p-4">
        <label className="field-label" htmlFor="bulk-job-links">
          Paste links (one per line)
        </label>
        <p className="mb-2 text-xs text-content-muted">
          Paste your links here (one per line), review them, then click{" "}
          <span className="font-medium text-content">Parse links</span> to add them to the
          spreadsheet. Duplicate links are skipped.
        </p>
        <textarea
          id="bulk-job-links"
          value={bulkText}
          onChange={(event) => {
            setBulkText(event.target.value);
            setBulkMessage(null);
          }}
          rows={5}
          placeholder={`https://example.com/jobs/senior-engineer\nhttps://boards.greenhouse.io/company/jobs/123`}
          className="field-input min-h-[120px] w-full font-mono text-sm"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={bulkPreviewCount === 0}
            onClick={applyBulkParse}
          >
            Parse {bulkPreviewCount > 0 ? `${bulkPreviewCount} link${bulkPreviewCount === 1 ? "" : "s"}` : "links"}
          </Button>
          {bulkMessage ? (
            <span
              className={cn(
                "text-xs",
                bulkMessage.includes("added")
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-content-muted",
              )}
              role="status"
            >
              {bulkMessage}
            </span>
          ) : bulkText.trim() ? (
            <span className="text-xs text-content-muted">
              {bulkPreviewCount > 0
                ? `${bulkPreviewCount} valid link${bulkPreviewCount === 1 ? "" : "s"} found`
                : "No valid http(s) links found"}
            </span>
          ) : null}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-surface-elevated shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-muted/80">
                <th className="w-10 border-r border-border px-2 py-2 text-center text-xs font-semibold text-content-muted">
                  #
                </th>
                <th className="w-40 border-r border-border px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-content-muted">
                  Date
                </th>
                <th className="min-w-[320px] px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-content-muted">
                  Job link
                </th>
                <th className="w-10 px-1 py-2" aria-hidden />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr
                  key={row.id}
                  className={cn(
                    "border-b border-border-muted last:border-b-0",
                    index % 2 === 0 ? "bg-surface-elevated" : "bg-surface-muted/20",
                  )}
                >
                  <td className="border-r border-border-muted px-2 py-0 text-center text-xs tabular-nums text-content-muted">
                    {index + 1}
                  </td>
                  <td className="border-r border-border-muted p-0">
                    <input
                      type="date"
                      value={row.date}
                      onChange={(event) =>
                        updateRow(index, { date: event.target.value })
                      }
                      onPaste={(event) => handlePaste(event, index)}
                      className="h-10 w-full bg-transparent px-3 text-sm text-content outline-none focus:bg-primary/5"
                      aria-label={`Date for row ${index + 1}`}
                    />
                  </td>
                  <td className="p-0">
                    <input
                      type="url"
                      value={row.url}
                      onChange={(event) =>
                        updateRow(index, { url: event.target.value })
                      }
                      onPaste={(event) => handlePaste(event, index)}
                      placeholder="https://..."
                      className="h-10 w-full bg-transparent px-3 font-mono text-sm text-content outline-none placeholder:text-content-muted focus:bg-primary/5"
                      aria-label={`Job link for row ${index + 1}`}
                    />
                  </td>
                  <td className="px-1 py-0 text-center">
                    <button
                      type="button"
                      onClick={() => removeRow(index)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-content-muted hover:bg-surface-muted hover:text-content"
                      aria-label={`Remove row ${index + 1}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => addRows(5)}
          >
            <Plus className="h-3.5 w-3.5" />
            Add 5 rows
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={fillTodayForEmptyDates}
          >
            Fill today&apos;s date
          </Button>
        </div>
        <p className="text-xs text-content-muted">
          {validCount > 0
            ? `${validCount} link${validCount === 1 ? "" : "s"} ready to save`
            : "Enter a date and job link on each row you want to add"}
        </p>
      </div>

      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={submitting || validCount === 0 || !skill.trim()}>
          {submitting
            ? "Saving…"
            : skill.trim()
              ? `Save ${validCount} ${skill} link${validCount === 1 ? "" : "s"}`
              : `Save ${validCount} link${validCount === 1 ? "" : "s"}`}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
