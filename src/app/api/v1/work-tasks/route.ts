import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/auth/require-session";
import { createWorkTask } from "@/server/work-tasks/service";
import { jsonData, jsonError } from "@/server/http/errors";
import type { CreateWorkTaskInput } from "@/types/work-tasks";

export async function POST(request: NextRequest) {
  try {
    const { user } = await requireSession();
    const body = (await request.json()) as CreateWorkTaskInput;
    const service = createServiceClient();
    const assignments = await createWorkTask(service, user, body);
    return jsonData({ assignments }, 201);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
