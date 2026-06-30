import { NextRequest } from "next/server";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import {
  requireManagerLike,
  requireSession,
} from "@/server/auth/require-session";
import { assignInterviewCaller } from "@/server/assignments/service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const { id } = await context.params;
    const body = (await request.json()) as { callerId?: string };

    if (!body.callerId) {
      throw new ApiError(400, "callerId is required");
    }

    await assignInterviewCaller(supabase, id, body.callerId);
    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
