const INVALID_PATH_CHARS = /[<>:"/\\|?*\u0000-\u001f]/g;

function isMissingJobLabel(value: string | undefined): boolean {
  if (!value?.trim()) return true;
  const normalized = value.trim().toLowerCase();
  return (
    normalized === "not specified" ||
    normalized === "unknown" ||
    normalized === "unknown company" ||
    normalized === "untitled role" ||
    normalized === "role"
  );
}

export function sanitizeResumePathSegment(value: string, maxLength: number): string {
  return (
    value
      .trim()
      .replace(INVALID_PATH_CHARS, "_")
      .replace(/\s+/g, " ")
      .replace(/\.+$/g, "")
      .slice(0, maxLength)
      .trim() || "Job"
  );
}

/** Folder name under the bidder's chosen save directory (company, or company + role). */
export function buildResumeFolderName(options: {
  company?: string;
  role?: string;
  jobUrl?: string;
}): string {
  const company = isMissingJobLabel(options.company) ? undefined : options.company?.trim();
  const role = isMissingJobLabel(options.role) ? undefined : options.role?.trim();

  if (company && role) {
    return sanitizeResumePathSegment(`${company} - ${role}`, 96);
  }
  if (company) {
    return sanitizeResumePathSegment(company, 80);
  }
  if (role) {
    return sanitizeResumePathSegment(role, 80);
  }
  if (options.jobUrl?.trim()) {
    try {
      const url = new URL(options.jobUrl.trim());
      const host = url.hostname.replace(/^www\./i, "");
      const pathBit = url.pathname.split("/").filter(Boolean)[0];
      const label = pathBit ? `${host}_${pathBit}` : host;
      return sanitizeResumePathSegment(label, 80);
    } catch {
      // fall through
    }
  }
  return "Job_Application";
}

/** PDF file name inside the job folder — bench profile display name only. */
export function buildResumeProfileFilename(profileDisplayName: string): string {
  const base = sanitizeResumePathSegment(profileDisplayName, 80);
  return `${base}.pdf`;
}

export interface JobResumeDownloadLayout {
  folderName: string;
  fileName: string;
  /** folder/file for display */
  relativePath: string;
}

export function buildJobResumeDownloadLayout(options: {
  profileDisplayName: string;
  company?: string;
  role?: string;
  jobUrl?: string;
}): JobResumeDownloadLayout {
  const folderName = buildResumeFolderName(options);
  const fileName = buildResumeProfileFilename(options.profileDisplayName);
  return {
    folderName,
    fileName,
    relativePath: `${folderName}/${fileName}`,
  };
}

/** @deprecated use buildResumeProfileFilename + buildResumeFolderName */
export function buildResumeDownloadFilename(options: {
  firstName?: string;
  lastName?: string;
  profileDisplayName?: string;
  role?: string;
  company?: string;
}): string {
  const person =
    options.profileDisplayName?.trim() ||
    [options.firstName, options.lastName].filter(Boolean).join(" ").trim() ||
    "Candidate";
  return buildResumeProfileFilename(person);
}
