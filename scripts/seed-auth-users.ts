/**
 * Seeds Supabase Auth users + profiles for all demo roles.
 *
 * Prerequisites:
 * 1. From repo root: npm run db:push
 * 2. Env vars in apps/web/.env.local
 *
 * Usage (repo root): npm run seed:users
 */
import { createClient } from "@supabase/supabase-js";
import { loadWebEnv } from "./load-env";

loadWebEnv();

const ORG_ID = "11111111-1111-1111-1111-111111111111";
const TEAM_ID = "22222222-2222-2222-2222-222222222222";
const DEMO_PASSWORD = "password123";

const SEED_USERS = [
  {
    email: "bidder@agency.com",
    firstName: "Alex",
    lastName: "Rivera",
    role: "bidder",
    teamId: TEAM_ID,
  },
  {
    email: "bidder2@agency.com",
    firstName: "Jamie",
    lastName: "Fox",
    role: "bidder",
    teamId: TEAM_ID,
  },
  {
    email: "caller@agency.com",
    firstName: "Jordan",
    lastName: "Lee",
    role: "caller",
    teamId: TEAM_ID,
  },
  {
    email: "caller2@agency.com",
    firstName: "Chris",
    lastName: "Park",
    role: "caller",
    teamId: TEAM_ID,
  },
  {
    email: "provider@agency.com",
    firstName: "Sam",
    lastName: "Chen",
    role: "profile_provider",
    teamId: null,
  },
  {
    email: "manager@agency.com",
    firstName: "Morgan",
    lastName: "Patel",
    role: "manager",
    teamId: TEAM_ID,
  },
  {
    email: "admin@agency.com",
    firstName: "Taylor",
    lastName: "Brooks",
    role: "admin",
    teamId: null,
  },
  {
    email: "super@agency.com",
    firstName: "Casey",
    lastName: "Nguyen",
    role: "super_admin",
    teamId: null,
  },
] as const;

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local",
    );
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  for (const seed of SEED_USERS) {
    const email = seed.email.toLowerCase();

    const { data: listData, error: listError } =
      await supabase.auth.admin.listUsers();
    if (listError) throw listError;

    let userId = listData.users.find((u) => u.email === email)?.id;

    if (!userId) {
      const { data, error } = await supabase.auth.admin.createUser({
        email,
        password: DEMO_PASSWORD,
        email_confirm: true,
        user_metadata: {
          first_name: seed.firstName,
          last_name: seed.lastName,
        },
      });

      if (error) throw error;
      userId = data.user.id;
      console.log(`Created auth user: ${email}`);
    } else {
      const { error } = await supabase.auth.admin.updateUserById(userId, {
        password: DEMO_PASSWORD,
      });
      if (error) throw error;
      console.log(`Updated password: ${email}`);
    }

    const { error: profileError } = await supabase.from("profiles").upsert(
      {
        id: userId,
        organization_id: ORG_ID,
        team_id: seed.teamId,
        email,
        first_name: seed.firstName,
        last_name: seed.lastName,
        role: seed.role,
        status: "active",
      },
      { onConflict: "id" },
    );

    if (profileError) throw profileError;
    console.log(`Upserted profile: ${email} (${seed.role})`);
  }

  console.log("\nDone. Sign in with password:", DEMO_PASSWORD);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
