import { NextRequest } from "next/server";
import { requireSession } from "@/server/auth/require-session";
import { setJobApplyBlockedByManager } from "@/server/jobs/apply-blocked";
import { jsonData, jsonError } from "@/server/http/errors";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { supabase, user } = await requireSession();
    const { id } = await context.params;
    const body = (await request.json()) as { reason?: string | null };

    await setJobApplyBlockedByManager(supabase, user, id, body.reason ?? null);
    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
