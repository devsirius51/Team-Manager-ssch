import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/auth/require-session";
import { uploadWorkTaskAttachment } from "@/server/work-tasks/service";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireSession();
    const { id } = await context.params;
    const form = await request.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      throw new ApiError(400, "file is required");
    }

    const service = createServiceClient();
    const attachment = await uploadWorkTaskAttachment(service, user, id, {
      file,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
    });

    return jsonData({ attachment }, 201);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
