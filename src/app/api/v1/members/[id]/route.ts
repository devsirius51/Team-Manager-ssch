import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import {
  requireManagerLike,
  requireSession,
} from "@/server/auth/require-session";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import { deleteMember, updateMemberBidderSettings, updateMemberStatus } from "@/server/members/service";
import { UserStatus } from "@/types";
import type { BidderMemberInput } from "@/types";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireSession();
    requireManagerLike(user);

    const { id } = await context.params;
    const body = (await request.json()) as {
      status?: UserStatus;
      bidder?: BidderMemberInput;
    };

    if (body.bidder) {
      const service = createServiceClient();
      const member = await updateMemberBidderSettings(service, user, id, body.bidder);
      return jsonData(member);
    }

    if (body.status !== UserStatus.ACTIVE && body.status !== UserStatus.INACTIVE) {
      throw new ApiError(400, "status must be active or inactive");
    }

    const service = createServiceClient();
    const member = await updateMemberStatus(service, user, id, body.status);

    return jsonData(member);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireSession();
    requireManagerLike(user);

    const { id } = await context.params;
    const service = createServiceClient();
    await deleteMember(service, user, id);

    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
