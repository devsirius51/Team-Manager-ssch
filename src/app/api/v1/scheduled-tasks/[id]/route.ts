import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/auth/require-session";
import {
  deleteScheduledTask,
  updateScheduledTask,
} from "@/server/scheduled-tasks/service";
import { jsonData, jsonError } from "@/server/http/errors";
import type { UpdateScheduledTaskInput } from "@/types/scheduled-tasks";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireSession();
    const { id } = await context.params;
    const body = (await request.json()) as UpdateScheduledTaskInput;

    const service = createServiceClient();
    const task = await updateScheduledTask(service, user, id, body);

    return jsonData({ task });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireSession();
    const { id } = await context.params;

    const service = createServiceClient();
    await deleteScheduledTask(service, user, id);

    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
