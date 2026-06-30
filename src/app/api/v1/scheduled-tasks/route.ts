import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/auth/require-session";
import {
  createScheduledTask,
  listScheduledTasks,
} from "@/server/scheduled-tasks/service";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import type { CreateScheduledTaskInput } from "@/types/scheduled-tasks";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    const params = request.nextUrl.searchParams;

    const from = params.get("from");
    const to = params.get("to");
    if (!from || !to) {
      throw new ApiError(400, "from and to are required (ISO timestamps)");
    }

    const service = createServiceClient();
    const result = await listScheduledTasks(service, user, {
      from,
      to,
      assigneeId: params.get("assigneeId"),
    });

    return jsonData(result);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await requireSession();
    const body = (await request.json()) as CreateScheduledTaskInput;

    const service = createServiceClient();
    const task = await createScheduledTask(service, user, body);

    return jsonData({ task }, 201);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
