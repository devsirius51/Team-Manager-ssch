import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/auth/require-session";
import { cancelPendingWorkTaskAssignments } from "@/server/work-tasks/service";
import { jsonData, jsonError } from "@/server/http/errors";
import type { CancelWorkTaskPendingInput } from "@/types/work-tasks";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireSession();
    const { id } = await context.params;
    const body = (await request.json()) as CancelWorkTaskPendingInput;
    const service = createServiceClient();
    const cancelled = await cancelPendingWorkTaskAssignments(service, user, id, body);
    return jsonData({ cancelled });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
