import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import {
  requireManagerLike,
  requireSession,
} from "@/server/auth/require-session";
import {
  deleteJob,
  updateJobSkipReason,
} from "@/server/jobs/service";
import { UserRole } from "@/types";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { supabase, user } = await requireSession();

    if (user.role !== UserRole.BIDDER) {
      throw new ApiError(403, "Only bidders can update skip reasons");
    }

    const { id } = await context.params;
    const body = (await request.json()) as { skipReason?: string | null };

    await updateJobSkipReason(supabase, id, body.skipReason ?? null);
    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const { id } = await context.params;
    const service = createServiceClient();

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("organization_id")
      .eq("id", user.id)
      .single();

    if (profileError || !profile?.organization_id) {
      throw new ApiError(500, "Could not resolve organization");
    }

    await deleteJob(service, profile.organization_id, id);
    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
