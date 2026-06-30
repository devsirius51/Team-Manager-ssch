import { api, ApiRequestError } from "@/lib/api/client";
import type { GenerateResumeInput, GenerateResumeResult } from "@/types/resume-generation";

const PDF_MIME = "application/pdf";

export function generateResume(input: GenerateResumeInput) {
  return api<{ result: GenerateResumeResult }>("/resumes/generate", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function pdfBase64ToBlob(base64: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: PDF_MIME });
}

export function resumeBlobFromResult(result: GenerateResumeResult): Blob {
  return pdfBase64ToBlob(result.pdfBase64);
}

export function saveResumeBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function downloadResumeFile(downloadId: string, filename: string) {
  const res = await fetch(`/api/v1/resumes/download/${downloadId}`, {
    credentials: "include",
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new ApiRequestError(res.status, body.error ?? "Download failed");
  }

  const blob = await res.blob();
  saveResumeBlob(blob, filename);
  return blob;
}

export function downloadResumeFromResult(
  result: GenerateResumeResult,
  options?: { filename?: string; save?: boolean },
): Blob {
  const blob = resumeBlobFromResult(result);
  if (options?.save !== false) {
    saveResumeBlob(blob, options?.filename ?? result.filename);
  }
  return blob;
}
