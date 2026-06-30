import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/auth/require-session";
import { listScheduledTasks } from "@/server/scheduled-tasks/service";
import { jsonData, jsonError } from "@/server/http/errors";

const REMINDER_LOOKAHEAD_MS = 48 * 60 * 60 * 1000;

/** Pending tasks in the next 48h for reminder polling (own tasks + org/team view for managers/admins). */
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireSession();
    const service = createServiceClient();
    const from = new Date().toISOString();
    const to = new Date(Date.now() + REMINDER_LOOKAHEAD_MS).toISOString();

    const result = await listScheduledTasks(service, user, { from, to });
    return jsonData({
      ...result,
      tasks: result.tasks.filter((task) => task.status === "pending"),
    });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
