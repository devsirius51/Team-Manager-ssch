import { NextRequest, NextResponse } from "next/server";
import { canApplyForJobs } from "@/lib/auth/scope";
import { requireSession } from "@/server/auth/require-session";
import { getResumeDownload } from "@/server/resumes/download-cache";
import { ApiError, jsonError } from "@/server/http/errors";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function contentTypeForFilename(filename: string) {
  if (filename.toLowerCase().endsWith(".pdf")) {
    return "application/pdf";
  }
  return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireSession();

    if (!canApplyForJobs(user.role)) {
      throw new ApiError(403, "Forbidden");
    }

    const { id } = await context.params;
    const entry = getResumeDownload(id);

    if (!entry) {
      throw new ApiError(404, "Download expired or not found");
    }

    return new NextResponse(new Uint8Array(entry.buffer), {
      status: 200,
      headers: {
        "Content-Type": contentTypeForFilename(entry.filename),
        "Content-Disposition": `attachment; filename="${entry.filename.replace(/"/g, "")}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
