import type { CreateJobInput } from "@/types/jobs-pool";

export const MAX_JOB_LINK_ROWS = 200;
export const JOB_LINK_NOT_SPECIFIED = "Not specified";

export interface JobLinkSpreadsheetRow {
  id: string;
  date: string;
  url: string;
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function deriveTitleFromUrl(url: string): string {
  try {
    const pathname = new URL(url).pathname;
    const segment = pathname.split("/").filter(Boolean).pop();
    if (!segment) return "Untitled role";
    return decodeURIComponent(segment)
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  } catch {
    return "Untitled role";
  }
}

export function deriveCompanyFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const label = host.split(".")[0] ?? host;
    return label.charAt(0).toUpperCase() + label.slice(1);
  } catch {
    return "Unknown company";
  }
}

export function todayDateInputValue(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function normalizePastedDate(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return "";

  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function postedAtFromDateInput(date: string | undefined): string | undefined {
  if (!date?.trim()) return undefined;
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return undefined;
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).toISOString();
}

export function createEmptySpreadsheetRow(date = ""): JobLinkSpreadsheetRow {
  return {
    id: crypto.randomUUID(),
    date,
    url: "",
  };
}

export function createEmptySpreadsheetRows(count: number): JobLinkSpreadsheetRow[] {
  return Array.from({ length: count }, () => createEmptySpreadsheetRow());
}

export function jobLinkRowsToCreateInputs(
  rows: { date?: string; url: string; techStack?: string[] }[],
  batchSkill?: string,
): CreateJobInput[] {
  const seen = new Set<string>();
  const jobs: CreateJobInput[] = [];
  const skill = batchSkill?.trim();
  const techStack = skill ? [skill] : undefined;

  for (const row of rows) {
    const url = row.url?.trim() ?? "";
    if (!url || !isValidHttpUrl(url)) continue;

    const key = url.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    jobs.push({
      url,
      title: JOB_LINK_NOT_SPECIFIED,
      company: JOB_LINK_NOT_SPECIFIED,
      postedAt: postedAtFromDateInput(row.date),
      techStack: row.techStack?.length ? row.techStack : techStack,
    });

    if (jobs.length >= MAX_JOB_LINK_ROWS) break;
  }

  return jobs;
}

export function rowsToJobInputs(rows: JobLinkSpreadsheetRow[]): CreateJobInput[] {
  return jobLinkRowsToCreateInputs(
    rows.map((row) => ({ date: row.date || undefined, url: row.url })),
  );
}

export function countValidSpreadsheetRows(rows: JobLinkSpreadsheetRow[]): number {
  return rowsToJobInputs(rows).length;
}

export function parseSpreadsheetPaste(
  text: string,
  startRowIndex: number,
  currentRows: JobLinkSpreadsheetRow[],
): JobLinkSpreadsheetRow[] {
  const lines = normalizePasteText(text).split("\n").filter((line) => line.trim());
  if (lines.length === 0) return currentRows;

  const next = [...currentRows];
  while (next.length < startRowIndex + lines.length) {
    next.push(createEmptySpreadsheetRow());
  }

  lines.forEach((line, offset) => {
    const index = startRowIndex + offset;
    const parsed = parseJobLinkLine(line);
    const existing = next[index] ?? createEmptySpreadsheetRow();

    next[index] = {
      ...existing,
      date: parsed.date || existing.date,
      url: parsed.url || existing.url,
    };
  });

  return next;
}

function normalizePasteText(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

function stripTrailingUrlPunctuation(url: string): string {
  return url.replace(/[.,;)\]>]+$/g, "");
}

function extractUrlsFromPastedText(text: string): string[] {
  const normalized = normalizePasteText(text).trim();
  if (!normalized) return [];

  const seen = new Set<string>();
  const urls: string[] = [];

  function addUrl(candidate: string) {
    const url = stripTrailingUrlPunctuation(candidate.trim());
    if (!url || !isValidHttpUrl(url)) return;
    const key = url.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    urls.push(url);
  }

  const lines = normalized.split("\n").map((line) => line.trim()).filter(Boolean);

  for (const line of lines) {
    const segments = line.includes("\t") ? line.split("\t") : [line];
    for (const segment of segments) {
      const trimmed = segment.trim();
      if (!trimmed) continue;

      const parsed = parseJobLinkLine(trimmed);
      if (parsed.url) {
        addUrl(parsed.url);
        continue;
      }

      for (const match of trimmed.matchAll(/https?:\/\/[^\s<>"']+/gi)) {
        addUrl(match[0]);
      }
    }
  }

  if (urls.length === 0) {
    for (const match of normalized.matchAll(/https?:\/\/[^\s<>"']+/gi)) {
      addUrl(match[0]);
    }
  }

  return urls;
}

function parseJobLinkLine(line: string): { date: string; url: string } {
  const trimmed = line.trim();
  if (!trimmed) return { date: "", url: "" };

  const parts = trimmed.split("\t").map((part) => part.trim());
  let date = "";
  let url = "";

  if (parts.length >= 2) {
    if (isValidHttpUrl(parts[0])) {
      url = parts[0];
      date = normalizePastedDate(parts[1]);
    } else {
      date = normalizePastedDate(parts[0]);
      url = parts.find((part) => isValidHttpUrl(part)) ?? "";
    }
  } else {
    const single = parts[0] ?? trimmed;
    if (isValidHttpUrl(single)) {
      url = single;
    } else {
      const match = single.match(/https?:\/\/\S+/i);
      if (match && isValidHttpUrl(match[0])) {
        url = match[0];
      } else {
        date = normalizePastedDate(single);
      }
    }
  }

  return { date, url };
}

/** Parse a block of text with one job link per line (duplicates skipped). */
export function parseBulkJobLinkText(text: string): JobLinkSpreadsheetRow[] {
  const today = todayDateInputValue();
  const urls = extractUrlsFromPastedText(text);

  return urls.slice(0, MAX_JOB_LINK_ROWS).map((url) => ({
    ...createEmptySpreadsheetRow(today),
    url,
  }));
}
