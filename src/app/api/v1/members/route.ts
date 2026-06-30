import { NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import {
  requireManagerLike,
  requireSession,
} from "@/server/auth/require-session";
import { jsonData, jsonError, ApiError } from "@/server/http/errors";
import {
  createMember,
  getDefaultMemberPassword,
  listMembers,
} from "@/server/members/service";
import { UserRole } from "@/types";
import type { BidderMemberInput, CallerMemberInput } from "@/types";

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireSession();
    requireManagerLike(user);

    const members = await listMembers(supabase, user);
    return jsonData(members);
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await requireSession();
    requireManagerLike(user);

    const body = (await request.json()) as {
      email?: string;
      firstName?: string;
      lastName?: string;
      role?: UserRole;
      teamId?: string | null;
      caller?: CallerMemberInput;
      bidder?: BidderMemberInput;
    };

    if (!body.email?.trim() || !body.firstName?.trim() || !body.lastName?.trim()) {
      throw new ApiError(400, "Email, first name, and last name are required");
    }

    if (!body.role) {
      throw new ApiError(400, "Role is required");
    }

    const service = createServiceClient();
    const member = await createMember(service, user, {
      email: body.email,
      firstName: body.firstName,
      lastName: body.lastName,
      role: body.role,
      teamId: body.teamId ?? null,
      caller: body.caller,
      bidder: body.bidder,
    });

    return jsonData(
      { member, temporaryPassword: getDefaultMemberPassword() },
      201,
    );
  } catch (error) {
    return jsonError(error, request.nextUrl.pathname);
  }
}
