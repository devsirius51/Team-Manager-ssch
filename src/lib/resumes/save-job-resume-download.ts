import JSZip from "jszip";
import {
  buildJobResumeDownloadLayout,
  type JobResumeDownloadLayout,
} from "@/lib/resumes/download-filename";
import { saveResumeBlob } from "@/lib/api/resumes";

const DB_NAME = "team-management-resumes";
const STORE_NAME = "handles";
const ROOT_DIR_KEY = "download-root";

export interface JobResumeDownloadContext {
  profileDisplayName: string;
  company?: string;
  role?: string;
  jobUrl?: string;
}

export type JobResumeSaveMethod = "folder" | "zip" | "flat";

export interface JobResumeSaveResult {
  method: JobResumeSaveMethod;
  layout: JobResumeDownloadLayout;
  message?: string;
}

function supportsFileSystemAccess(): boolean {
  return typeof window !== "undefined" && "showDirectoryPicker" in window;
}

function openHandleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open storage"));
  });
}

async function readStoredRootDir(): Promise<FileSystemDirectoryHandle | null> {
  if (!supportsFileSystemAccess()) return null;
  try {
    const db = await openHandleDb();
    return await new Promise<FileSystemDirectoryHandle | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const request = tx.objectStore(STORE_NAME).get(ROOT_DIR_KEY);
      request.onsuccess = () => resolve((request.result as FileSystemDirectoryHandle) ?? null);
      request.onerror = () => reject(request.error ?? new Error("Could not read folder"));
    });
  } catch {
    return null;
  }
}

async function writeStoredRootDir(handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openHandleDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(handle, ROOT_DIR_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not save folder"));
  });
}

async function ensureRootDirPermission(
  handle: FileSystemDirectoryHandle,
): Promise<boolean> {
  const permission = await handle.requestPermission({ mode: "readwrite" });
  return permission === "granted";
}

/** Ask the bidder once where company subfolders should be created. */
export async function pickResumeDownloadRootFolder(): Promise<FileSystemDirectoryHandle | null> {
  if (!supportsFileSystemAccess()) return null;
  const handle = await window.showDirectoryPicker({ mode: "readwrite" });
  if (!(await ensureRootDirPermission(handle))) return null;
  await writeStoredRootDir(handle);
  return handle;
}

async function resolveRootDir(
  promptIfMissing: boolean,
): Promise<FileSystemDirectoryHandle | null> {
  let handle = await readStoredRootDir();
  if (handle && (await ensureRootDirPermission(handle))) {
    return handle;
  }
  if (!promptIfMissing || !supportsFileSystemAccess()) {
    return null;
  }
  return pickResumeDownloadRootFolder();
}

async function saveToFolderStructure(
  blob: Blob,
  layout: JobResumeDownloadLayout,
  root: FileSystemDirectoryHandle,
): Promise<void> {
  const jobDir = await root.getDirectoryHandle(layout.folderName, { create: true });
  const fileHandle = await jobDir.getFileHandle(layout.fileName, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(blob);
  await writable.close();
}

async function saveAsZipDownload(blob: Blob, layout: JobResumeDownloadLayout): Promise<void> {
  const zip = new JSZip();
  zip.file(layout.relativePath, blob);
  const zipBlob = await zip.generateAsync({ type: "blob" });
  saveResumeBlob(zipBlob, `${layout.folderName}.zip`);
}

function saveFlatFallback(blob: Blob, layout: JobResumeDownloadLayout): void {
  saveResumeBlob(blob, `${layout.folderName} - ${layout.fileName}`);
}

/**
 * Save resume as `{root}/{Company - Role}/{Profile Name}.pdf`.
 * Falls back to a zip (folder inside) or a flat filename when folder API unavailable.
 */
export async function saveResumeForJobDownload(
  blob: Blob,
  context: JobResumeDownloadContext,
  options?: { promptForRootFolder?: boolean },
): Promise<JobResumeSaveResult> {
  const layout = buildJobResumeDownloadLayout(context);

  if (supportsFileSystemAccess()) {
    const root = await resolveRootDir(options?.promptForRootFolder ?? true);
    if (root) {
      await saveToFolderStructure(blob, layout, root);
      return {
        method: "folder",
        layout,
        message: `Saved to ${layout.relativePath}`,
      };
    }
  }

  try {
    await saveAsZipDownload(blob, layout);
    return {
      method: "zip",
      layout,
      message: `Downloaded ${layout.folderName}.zip — extract it to get ${layout.relativePath}`,
    };
  } catch {
    saveFlatFallback(blob, layout);
    return {
      method: "flat",
      layout,
      message: `Saved as ${layout.folderName} - ${layout.fileName}`,
    };
  }
}

export function canPickResumeDownloadFolder(): boolean {
  return supportsFileSystemAccess();
}

export async function hasResumeDownloadRootFolder(): Promise<boolean> {
  const handle = await readStoredRootDir();
  if (!handle) return false;
  return ensureRootDirPermission(handle);
}
