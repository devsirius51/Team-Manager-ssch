import type { SupabaseClient } from "@supabase/supabase-js";
import {
  canManageMember,
  getCreatableMemberRoles,
  memberRequiresTeam,
} from "@/lib/members/members";
import { normalizeTelegramUsername } from "@/lib/bidders/bidder";
import {
  mapProfileToUser,
  PROFILE_MEMBER_SELECT,
  type ProfileRow,
} from "@/server/auth/profile";
import { ApiError } from "@/server/http/errors";
import { BidderType, User, UserRole, UserStatus } from "@/types";
import type { BidderMemberInput, CallerMemberInput } from "@/types";

const DEFAULT_MEMBER_PASSWORD = "password123";

const MEMBER_ROLES: UserRole[] = [
  UserRole.CALLER,
  UserRole.BIDDER,
  UserRole.MANAGER,
  UserRole.ADMIN,
  UserRole.SUPER_ADMIN,
];

export interface CreateMemberInput {
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  teamId?: string | null;
  caller?: CallerMemberInput;
  bidder?: BidderMemberInput;
}

function parseMainSkills(raw: string | string[] | undefined | null): string[] {
  if (Array.isArray(raw)) {
    return raw.map((item) => item.trim()).filter(Boolean);
  }
  if (!raw?.trim()) return [];
  return raw
    .split(/[,;|]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeCallerInput(
  role: UserRole,
  caller?: CallerMemberInput,
): CallerMemberInput | null {
  if (role !== UserRole.CALLER || !caller) return null;

  const years = caller.yearsExperience;
  const yearsExperience =
    years === null || years === undefined || years === ("" as unknown as number)
      ? null
      : Number.isFinite(Number(years))
        ? Math.max(0, Math.floor(Number(years)))
        : null;

  return {
    phone: caller.phone?.trim() || null,
    country: caller.country?.trim() || null,
    timezone: caller.timezone?.trim() || null,
    linkedinUrl: caller.linkedinUrl?.trim() || null,
    mainSkills: parseMainSkills(caller.mainSkills),
    yearsExperience,
    managerNotes: caller.managerNotes?.trim() || null,
  };
}

function normalizeBidderInput(
  role: UserRole,
  bidder?: BidderMemberInput,
): {
  bidder_type: BidderType;
  rate_per_bid: number | null;
  telegram_username: string | null;
} | null {
  if (role !== UserRole.BIDDER) return null;

  const bidderType = bidder?.bidderType ?? BidderType.INTERNAL;
  if (bidderType === BidderType.EXTERNAL) {
    const rate = bidder?.ratePerBid;
    if (rate == null || !Number.isFinite(rate) || rate < 0) {
      throw new ApiError(400, "Rate per apply is required for external bidders");
    }

    let telegramUsername: string | null = null;
    if (bidder?.telegramUsername !== undefined && bidder.telegramUsername !== null) {
      telegramUsername = normalizeTelegramUsername(bidder.telegramUsername);
      if (bidder.telegramUsername.trim() && !telegramUsername) {
        throw new ApiError(400, "Enter a valid Telegram username (letters, numbers, underscores)");
      }
    }

    return {
      bidder_type: BidderType.EXTERNAL,
      rate_per_bid: Math.round(rate * 10000) / 10000,
      telegram_username: telegramUsername,
    };
  }

  return {
    bidder_type: BidderType.INTERNAL,
    rate_per_bid: null,
    telegram_username: null,
  };
}

function bidderFieldsForInsert(bidder: ReturnType<typeof normalizeBidderInput>) {
  if (!bidder) {
    return {
      bidder_type: BidderType.INTERNAL as BidderType,
      rate_per_bid: null,
      telegram_username: null,
    };
  }

  return {
    bidder_type: bidder.bidder_type,
    rate_per_bid: bidder.rate_per_bid,
    telegram_username: bidder.telegram_username,
  };
}

function callerFieldsForInsert(caller: CallerMemberInput | null) {
  if (!caller) {
    return {
      phone: null,
      country: null,
      timezone: null,
      linkedin_url: null,
      main_skills: [] as string[],
      years_experience: null,
      manager_notes: null,
    };
  }

  return {
    phone: caller.phone,
    country: caller.country,
    timezone: caller.timezone,
    linkedin_url: caller.linkedinUrl,
    main_skills: caller.mainSkills ?? [],
    years_experience: caller.yearsExperience,
    manager_notes: caller.managerNotes,
  };
}

export async function listMembers(
  supabase: SupabaseClient,
  actor: User,
): Promise<User[]> {
  let query = supabase
    .from("profiles")
    .select(PROFILE_MEMBER_SELECT)
    .in("role", MEMBER_ROLES)
    .order("last_name")
    .order("first_name");

  if (actor.role === UserRole.MANAGER) {
    if (!actor.teamId) {
      return [];
    }
    query = query
      .eq("team_id", actor.teamId)
      .in("role", [UserRole.CALLER, UserRole.BIDDER, UserRole.MANAGER]);
  }

  const { data, error } = await query;

  if (error) throw error;

  return (data ?? []).map((row) => mapProfileToUser(row as ProfileRow));
}

export async function getActorOrganizationId(
  service: SupabaseClient,
  actorId: string,
): Promise<string> {
  const { data, error } = await service
    .from("profiles")
    .select("organization_id")
    .eq("id", actorId)
    .single();

  if (error || !data) {
    throw new ApiError(500, "Could not resolve organization");
  }

  return data.organization_id;
}

export async function createMember(
  service: SupabaseClient,
  actor: User,
  input: CreateMemberInput,
): Promise<User> {
  const creatable = getCreatableMemberRoles(actor.role);
  if (!creatable.includes(input.role)) {
    throw new ApiError(403, "You cannot create members with this role");
  }

  let teamId = input.teamId ?? null;
  if (actor.role === UserRole.MANAGER) {
    if (!actor.teamId) {
      throw new ApiError(403, "Your manager account is not assigned to a team");
    }
    teamId = actor.teamId;
  }

  if (memberRequiresTeam(input.role) && !teamId) {
    throw new ApiError(400, "Team is required for this role");
  }

  const email = input.email.trim().toLowerCase();
  const organizationId = await getActorOrganizationId(service, actor.id);
  const caller = normalizeCallerInput(input.role, input.caller);
  const bidder = normalizeBidderInput(input.role, input.bidder);

  const { data: existingProfile } = await service
    .from("profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (existingProfile) {
    throw new ApiError(409, "A member with this email already exists");
  }

  const { data: authData, error: authError } =
    await service.auth.admin.createUser({
      email,
      password: DEFAULT_MEMBER_PASSWORD,
      email_confirm: true,
      user_metadata: {
        first_name: input.firstName.trim(),
        last_name: input.lastName.trim(),
      },
    });

  if (authError || !authData.user) {
    throw new ApiError(400, authError?.message ?? "Failed to create auth user");
  }

  const { data: profile, error: profileError } = await service
    .from("profiles")
    .insert({
      id: authData.user.id,
      organization_id: organizationId,
      team_id: memberRequiresTeam(input.role) ? teamId : null,
      email,
      first_name: input.firstName.trim(),
      last_name: input.lastName.trim(),
      role: input.role,
      status: UserStatus.ACTIVE,
      ...callerFieldsForInsert(caller),
      ...(input.role === UserRole.BIDDER ? bidderFieldsForInsert(bidder) : {}),
    })
    .select(PROFILE_MEMBER_SELECT)
    .single();

  if (profileError || !profile) {
    await service.auth.admin.deleteUser(authData.user.id);
    throw new ApiError(500, profileError?.message ?? "Failed to create profile");
  }

  return mapProfileToUser(profile as ProfileRow);
}

export async function updateMemberBidderSettings(
  service: SupabaseClient,
  actor: User,
  memberId: string,
  bidder: BidderMemberInput,
): Promise<User> {
  const target = await getMemberById(service, memberId);
  if (!target) {
    throw new ApiError(404, "Member not found");
  }

  if (target.role !== UserRole.BIDDER) {
    throw new ApiError(400, "Bidder settings apply only to bidders");
  }

  if (!canManageMember(actor, target)) {
    throw new ApiError(403, "Forbidden");
  }

  const normalized = normalizeBidderInput(UserRole.BIDDER, bidder);
  if (!normalized) {
    throw new ApiError(400, "Invalid bidder settings");
  }

  const { data, error } = await service
    .from("profiles")
    .update({
      bidder_type: normalized.bidder_type,
      rate_per_bid: normalized.rate_per_bid,
      telegram_username: normalized.telegram_username,
    })
    .eq("id", memberId)
    .select(PROFILE_MEMBER_SELECT)
    .single();

  if (error || !data) {
    throw new ApiError(500, error?.message ?? "Failed to update bidder settings");
  }

  return mapProfileToUser(data as ProfileRow);
}

export async function getMemberById(
  service: SupabaseClient,
  memberId: string,
): Promise<User | null> {
  const { data, error } = await service
    .from("profiles")
    .select(PROFILE_MEMBER_SELECT)
    .eq("id", memberId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return mapProfileToUser(data as ProfileRow);
}

export async function updateMemberStatus(
  service: SupabaseClient,
  actor: User,
  memberId: string,
  status: UserStatus,
): Promise<User> {
  const target = await getMemberById(service, memberId);
  if (!target) {
    throw new ApiError(404, "Member not found");
  }

  if (!canManageMember(actor, target)) {
    throw new ApiError(403, "Forbidden");
  }

  if (status !== UserStatus.ACTIVE && status !== UserStatus.INACTIVE) {
    throw new ApiError(400, "Invalid status");
  }

  const { data, error } = await service
    .from("profiles")
    .update({ status })
    .eq("id", memberId)
    .select(PROFILE_MEMBER_SELECT)
    .single();

  if (error || !data) {
    throw new ApiError(500, error?.message ?? "Failed to update member");
  }

  return mapProfileToUser(data as ProfileRow);
}

function formatAuthError(error: { message?: string; code?: string; status?: number }) {
  const message = error.message?.trim();
  if (message && message !== "{}") {
    return message;
  }
  if (error.code) {
    return `Could not delete account (${error.code})`;
  }
  return "Could not delete account. Linked records may still exist.";
}

/** Remove rows that block profile/auth deletion (FK ON DELETE RESTRICT). */
async function cleanupMemberDependencies(
  service: SupabaseClient,
  memberId: string,
) {
  const { data: applications, error: appsQueryError } = await service
    .from("applications")
    .select("id")
    .eq("bidder_id", memberId);

  if (appsQueryError) throw appsQueryError;

  const applicationIds = (applications ?? []).map((row) => row.id);

  if (applicationIds.length > 0) {
    const { error: interviewsError } = await service
      .from("interviews")
      .delete()
      .in("application_id", applicationIds);
    if (interviewsError) throw interviewsError;

    const { error: notesError } = await service
      .from("application_notes")
      .delete()
      .in("application_id", applicationIds);
    if (notesError) throw notesError;

    const { error: historyError } = await service
      .from("application_status_history")
      .delete()
      .in("application_id", applicationIds);
    if (historyError) throw historyError;

    const { error: appsError } = await service
      .from("applications")
      .delete()
      .eq("bidder_id", memberId);
    if (appsError) throw appsError;
  }

  const { error: notesByAuthorError } = await service
    .from("application_notes")
    .delete()
    .eq("author_id", memberId);
  if (notesByAuthorError) throw notesByAuthorError;

  const { error: historyByActorError } = await service
    .from("application_status_history")
    .delete()
    .eq("changed_by_id", memberId);
  if (historyByActorError) throw historyByActorError;

  const { error: profileAssignmentsError } = await service
    .from("profile_bidder_assignments")
    .delete()
    .or(`bidder_id.eq.${memberId},assigned_by_id.eq.${memberId}`);
  if (profileAssignmentsError) throw profileAssignmentsError;

  const { error: jobAssignmentsError } = await service
    .from("job_assignments")
    .delete()
    .or(`bidder_id.eq.${memberId},assigned_by_id.eq.${memberId}`);
  if (jobAssignmentsError) throw jobAssignmentsError;

  const { error: notificationsError } = await service
    .from("notifications")
    .delete()
    .eq("user_id", memberId);
  if (notificationsError) throw notificationsError;

  const { error: auditError } = await service
    .from("audit_events")
    .delete()
    .eq("actor_id", memberId);
  if (auditError) throw auditError;

  const { data: captures, error: capturesQueryError } = await service
    .from("application_captures")
    .select("storage_path")
    .eq("bidder_id", memberId);

  if (capturesQueryError) throw capturesQueryError;

  const storagePaths = (captures ?? [])
    .map((row) => row.storage_path)
    .filter((path): path is string => Boolean(path));

  if (storagePaths.length > 0) {
    const { error: storageError } = await service.storage
      .from("application-proofs")
      .remove(storagePaths);
    if (storageError) throw storageError;
  }

  if ((captures ?? []).length > 0) {
    const { error: capturesDeleteError } = await service
      .from("application_captures")
      .delete()
      .eq("bidder_id", memberId);
    if (capturesDeleteError) throw capturesDeleteError;
  }
}

export async function deleteMember(
  service: SupabaseClient,
  actor: User,
  memberId: string,
): Promise<void> {
  const target = await getMemberById(service, memberId);
  if (!target) {
    throw new ApiError(404, "Member not found");
  }

  if (!canManageMember(actor, target)) {
    throw new ApiError(403, "Forbidden");
  }

  if (target.role === UserRole.PROFILE_PROVIDER) {
    const { count, error: providerCheckError } = await service
      .from("candidate_profiles")
      .select("id", { count: "exact", head: true })
      .eq("provider_id", memberId);

    if (providerCheckError) throw providerCheckError;
    if (count && count > 0) {
      throw new ApiError(
        409,
        "Cannot delete a profile provider who still owns bench profiles. Pause them instead.",
      );
    }
  }

  try {
    await cleanupMemberDependencies(service, memberId);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to remove linked records";
    throw new ApiError(409, message);
  }

  const { error: authError } = await service.auth.admin.deleteUser(memberId);
  if (authError) {
    throw new ApiError(400, formatAuthError(authError));
  }
}

export function getDefaultMemberPassword() {
  return DEFAULT_MEMBER_PASSWORD;
}
