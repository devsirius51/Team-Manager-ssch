import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { requireManagerLike, requireSession } from "@/server/auth/require-session";
import { listAssignableMembers } from "@/server/scheduled-tasks/service";
import { jsonData, jsonError } from "@/server/http/errors";

export async function GET(request: NextRequest) {
  try {
    const { user } = await requireSession();
    requireManagerLike(user);

    const service = createServiceClient();
    const members = await listAssignableMembers(service, user);

    return jsonData({ members });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
