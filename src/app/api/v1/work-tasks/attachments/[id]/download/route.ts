import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/auth/require-session";
import { getWorkTaskAttachmentDownloadUrl } from "@/server/work-tasks/service";
import { jsonError } from "@/server/http/errors";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireSession();
    const { id } = await context.params;
    const service = createServiceClient();
    const { url } = await getWorkTaskAttachmentDownloadUrl(service, user, id);
    return Response.redirect(url, 302);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
