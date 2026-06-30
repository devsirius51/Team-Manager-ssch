import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/auth/require-session";
import {
  cancelWorkTaskAssignment,
  updateWorkTaskAssignment,
} from "@/server/work-tasks/service";
import { jsonData, jsonError } from "@/server/http/errors";
import type {
  CancelWorkTaskAssignmentInput,
  UpdateWorkTaskAssignmentInput,
} from "@/types/work-tasks";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireSession();
    const { id } = await context.params;
    const body = (await request.json()) as UpdateWorkTaskAssignmentInput;
    const service = createServiceClient();
    const assignment = await updateWorkTaskAssignment(service, user, id, body);
    return jsonData({ assignment });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
