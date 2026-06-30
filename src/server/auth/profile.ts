import type { SupabaseClient } from "@supabase/supabase-js";
import { User, UserRole, UserStatus, BidderType } from "@/types";
import type { CallerMemberInput } from "@/types";

export interface ProfileRow {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  status: UserStatus;
  team_id: string | null;
  teams: { name: string } | { name: string }[] | null;
  phone?: string | null;
  country?: string | null;
  timezone?: string | null;
  linkedin_url?: string | null;
  main_skills?: string[] | null;
  years_experience?: number | null;
  manager_notes?: string | null;
  bidder_type?: "internal" | "external" | null;
  rate_per_bid?: number | null;
  telegram_username?: string | null;
}

export const PROFILE_MEMBER_SELECT = `
  id,
  email,
  first_name,
  last_name,
  role,
  status,
  team_id,
  phone,
  country,
  timezone,
  linkedin_url,
  main_skills,
  years_experience,
  manager_notes,
  bidder_type,
  rate_per_bid,
  telegram_username,
  teams!profiles_team_id_fkey ( name )
`;

/** Lightweight select for login/session — avoids heavy join on every page load and API call */
export const PROFILE_SESSION_SELECT = `
  id,
  email,
  first_name,
  last_name,
  role,
  status,
  team_id,
  phone,
  country,
  timezone,
  linkedin_url,
  bidder_type,
  rate_per_bid,
  telegram_username
`;

export function mapProfileToUser(row: ProfileRow): User {
  const team = Array.isArray(row.teams) ? row.teams[0] : row.teams;

  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    role: row.role,
    status: row.status,
    teamId: row.team_id,
    teamName: team?.name,
    phone: row.phone ?? null,
    country: row.country ?? null,
    timezone: row.timezone ?? null,
    linkedinUrl: row.linkedin_url ?? null,
    mainSkills: row.main_skills ?? [],
    yearsExperience: row.years_experience ?? null,
    managerNotes: row.manager_notes ?? null,
    bidderType:
      row.role === UserRole.BIDDER
        ? (row.bidder_type as BidderType | null) ?? BidderType.INTERNAL
        : undefined,
    ratePerBid:
      row.role === UserRole.BIDDER && row.bidder_type === "external"
        ? row.rate_per_bid ?? null
        : undefined,
    telegramUsername:
      row.role === UserRole.BIDDER && row.bidder_type === "external"
        ? row.telegram_username ?? null
        : undefined,
  };
}

export async function fetchSessionProfile(
  supabase: SupabaseClient,
  userId: string,
): Promise<User | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_SESSION_SELECT)
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  let teams: ProfileRow["teams"] = null;
  if (data.team_id) {
    const { data: team } = await supabase
      .from("teams")
      .select("name")
      .eq("id", data.team_id)
      .maybeSingle();
    teams = team ? { name: team.name } : null;
  }

  return mapProfileToUser({ ...(data as ProfileRow), teams });
}

export async function fetchProfileByUserId(
  supabase: SupabaseClient,
  userId: string,
): Promise<User | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_MEMBER_SELECT)
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return mapProfileToUser(data as ProfileRow);
}

export async function getSessionUser(
  supabase: SupabaseClient,
): Promise<User | null> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session?.user) {
    return null;
  }

  return fetchSessionProfile(supabase, session.user.id);
}
