/**
 * Seeds demo domain data: candidate profiles, jobs, applications, interviews,
 * and profile-bidder assignments for manager workflows.
 *
 * Prerequisites:
 * 1. npm run db:push
 * 2. npm run seed:users
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { loadWebEnv } from "./load-env";

loadWebEnv();

const ORG_ID = "11111111-1111-1111-1111-111111111111";
const TEAM_ID = "22222222-2222-2222-2222-222222222222";

const PROFILE_SAM = "33333333-3333-3333-3333-333333333301";
const PROFILE_RILEY = "33333333-3333-3333-3333-333333333302";
const PROFILE_DANA = "33333333-3333-3333-3333-333333333303";

const JOB_TECHCORP = "44444444-4444-4444-4444-444444444401";
const JOB_STARTUP = "44444444-4444-4444-4444-444444444402";
const JOB_ENTERPRISE = "44444444-4444-4444-4444-444444444403";
const JOB_CLOUDSCALE = "44444444-4444-4444-4444-444444444404";

const APP_1 = "55555555-5555-5555-5555-555555555501";
const APP_2 = "55555555-5555-5555-5555-555555555502";
const APP_3 = "55555555-5555-5555-5555-555555555503";
const APP_4 = "55555555-5555-5555-5555-555555555504";
const APP_5 = "55555555-5555-5555-5555-555555555505";

const INTERVIEW_1 = "66666666-6666-6666-6666-666666666601";
const INTERVIEW_2 = "66666666-6666-6666-6666-666666666602";
const INTERVIEW_3 = "66666666-6666-6666-6666-666666666603";
const INTERVIEW_4 = "66666666-6666-6666-6666-666666666604";

async function getProfileIdByEmail(
  supabase: SupabaseClient,
  email: string,
): Promise<string> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", email.toLowerCase())
    .single();

  if (error || !data) {
    throw new Error(`Profile not found for ${email}. Run seed:users first.`);
  }

  return data.id;
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error("Missing Supabase env vars in .env.local");
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const [
    providerId,
    bidder1Id,
    bidder2Id,
    caller1Id,
    caller2Id,
    managerId,
  ] = await Promise.all([
    getProfileIdByEmail(supabase, "provider@agency.com"),
    getProfileIdByEmail(supabase, "bidder@agency.com"),
    getProfileIdByEmail(supabase, "bidder2@agency.com"),
    getProfileIdByEmail(supabase, "caller@agency.com"),
    getProfileIdByEmail(supabase, "caller2@agency.com"),
    getProfileIdByEmail(supabase, "manager@agency.com"),
  ]);

  const { error: teamError } = await supabase
    .from("teams")
    .update({ manager_id: managerId })
    .eq("id", TEAM_ID);
  if (teamError) throw teamError;

  const { error: profilesError } = await supabase.from("candidate_profiles").upsert(
    [
      {
        id: PROFILE_SAM,
        organization_id: ORG_ID,
        provider_id: providerId,
        display_name: "Sam Chen",
        title: "Senior Full Stack Engineer",
        summary:
          "10+ years building scalable web apps with React, Node, and AWS.",
        skills: ["React", "Node.js", "TypeScript", "PostgreSQL", "AWS"],
        status: "active",
        portfolio_url: "https://example.com/sam",
        linkedin_url: "https://linkedin.com/in/samchen",
        manager_notes:
          "Top performer — prioritize for staff-level remote roles.",
      },
      {
        id: PROFILE_RILEY,
        organization_id: ORG_ID,
        provider_id: providerId,
        display_name: "Riley Kim",
        title: "Staff Backend Engineer",
        summary: "Distributed systems, Go, Kubernetes, high-throughput APIs.",
        skills: ["Go", "Kubernetes", "gRPC", "Redis", "PostgreSQL"],
        status: "active",
        manager_notes: "Strong for backend/Go roles.",
      },
      {
        id: PROFILE_DANA,
        organization_id: ORG_ID,
        provider_id: providerId,
        display_name: "Dana Ortiz",
        title: "Senior DevOps Engineer",
        summary: "CI/CD, Terraform, observability, platform engineering.",
        skills: ["Terraform", "AWS", "Docker", "GitHub Actions", "Datadog"],
        status: "paused",
        manager_notes: "Paused bench — do not assign new applications.",
      },
    ],
    { onConflict: "id" },
  );
  if (profilesError) throw profilesError;

  const { error: jobsError } = await supabase.from("jobs").upsert(
    [
      {
        id: JOB_TECHCORP,
        organization_id: ORG_ID,
        source_type: "linkedin",
        url: "https://example.com/jobs/techcorp-senior-react",
        url_hash: "techcorp-senior-react",
        title: "Senior React Developer",
        company: "TechCorp Inc",
        location: "Remote",
        work_mode: "remote",
        employment_type: "full_time",
        status: "available",
        posted_at: "2026-06-18T10:00:00.000Z",
        scraped_at: "2026-06-19T06:00:00.000Z",
      },
      {
        id: JOB_STARTUP,
        organization_id: ORG_ID,
        source_type: "joblight",
        url: "https://example.com/jobs/startupxyz-fullstack",
        url_hash: "startupxyz-fullstack",
        title: "Full Stack Engineer",
        company: "StartupXYZ",
        location: "Remote",
        work_mode: "remote",
        employment_type: "full_time",
        status: "available",
        posted_at: "2026-06-17T08:00:00.000Z",
        scraped_at: "2026-06-19T06:15:00.000Z",
      },
      {
        id: JOB_ENTERPRISE,
        organization_id: ORG_ID,
        source_type: "manual",
        url: "https://example.com/jobs/enterprise-staff",
        url_hash: "enterprise-staff",
        title: "Staff Software Engineer",
        company: "Enterprise Co",
        location: "Remote",
        work_mode: "remote",
        employment_type: "full_time",
        status: "applied",
        posted_at: "2026-06-15T10:00:00.000Z",
        scraped_at: "2026-06-16T06:00:00.000Z",
      },
      {
        id: JOB_CLOUDSCALE,
        organization_id: ORG_ID,
        source_type: "manual",
        url: "https://example.com/jobs/cloudscale-sre",
        url_hash: "cloudscale-sre",
        title: "Site Reliability Engineer",
        company: "CloudScale",
        location: "Remote",
        work_mode: "remote",
        employment_type: "full_time",
        status: "closed",
        posted_at: "2026-06-05T10:00:00.000Z",
        scraped_at: "2026-06-06T06:00:00.000Z",
      },
    ],
    { onConflict: "id" },
  );
  if (jobsError) throw jobsError;

  const { error: tagsError } = await supabase.from("job_profile_tags").upsert(
    [
      {
        job_id: JOB_TECHCORP,
        candidate_profile_id: PROFILE_SAM,
        applied: true,
        skip_reason: null,
      },
      {
        job_id: JOB_TECHCORP,
        candidate_profile_id: PROFILE_RILEY,
        applied: false,
        skip_reason: "__eligible__",
      },
      {
        job_id: JOB_STARTUP,
        candidate_profile_id: PROFILE_RILEY,
        applied: true,
        skip_reason: null,
      },
      {
        job_id: JOB_STARTUP,
        candidate_profile_id: PROFILE_SAM,
        applied: false,
        skip_reason: "__eligible__",
      },
    ],
    { onConflict: "job_id,candidate_profile_id" },
  );
  if (tagsError) throw tagsError;

  const { error: appsError } = await supabase.from("applications").upsert(
    [
      {
        id: APP_1,
        organization_id: ORG_ID,
        job_id: JOB_ENTERPRISE,
        candidate_profile_id: PROFILE_SAM,
        bidder_id: bidder1Id,
        status: "interview_scheduled",
        submitted_at: "2026-06-17T11:00:00.000Z",
      },
      {
        id: APP_2,
        organization_id: ORG_ID,
        job_id: JOB_STARTUP,
        candidate_profile_id: PROFILE_RILEY,
        bidder_id: bidder1Id,
        status: "recruiter_replied",
        submitted_at: "2026-06-18T15:00:00.000Z",
      },
      {
        id: APP_3,
        organization_id: ORG_ID,
        job_id: JOB_TECHCORP,
        candidate_profile_id: PROFILE_SAM,
        bidder_id: bidder2Id,
        status: "submitted",
        submitted_at: "2026-06-20T10:00:00.000Z",
      },
      {
        id: APP_4,
        organization_id: ORG_ID,
        job_id: JOB_CLOUDSCALE,
        candidate_profile_id: PROFILE_DANA,
        bidder_id: bidder1Id,
        status: "won",
        submitted_at: "2026-06-10T12:00:00.000Z",
        offered_at: "2026-06-15T14:00:00.000Z",
      },
      {
        id: APP_5,
        organization_id: ORG_ID,
        job_id: JOB_TECHCORP,
        candidate_profile_id: PROFILE_RILEY,
        bidder_id: bidder1Id,
        status: "interview_scheduled",
        submitted_at: "2026-06-19T09:00:00.000Z",
      },
    ],
    { onConflict: "id" },
  );
  if (appsError) throw appsError;

  const { error: interviewsError } = await supabase.from("interviews").upsert(
    [
      {
        id: INTERVIEW_1,
        organization_id: ORG_ID,
        application_id: APP_1,
        caller_id: caller1Id,
        status: "scheduled",
        outcome: "pending",
        scheduled_at: "2026-06-21T21:00:00.000Z",
        timezone: "America/New_York",
        meeting_link: "https://meet.example.com/abc",
        recruiter_name: "Jane Smith",
      },
      {
        id: INTERVIEW_2,
        organization_id: ORG_ID,
        application_id: APP_2,
        caller_id: caller1Id,
        status: "completed",
        outcome: "next_round",
        scheduled_at: "2026-06-20T14:00:00.000Z",
        timezone: "America/New_York",
        recruiter_name: "Mike Johnson",
      },
      {
        id: INTERVIEW_3,
        organization_id: ORG_ID,
        application_id: APP_4,
        caller_id: caller2Id,
        status: "completed",
        outcome: "passed",
        scheduled_at: "2026-06-12T16:00:00.000Z",
        timezone: "America/Los_Angeles",
        completed_at: "2026-06-12T17:00:00.000Z",
      },
      {
        id: INTERVIEW_4,
        organization_id: ORG_ID,
        application_id: APP_5,
        caller_id: null,
        status: "scheduled",
        outcome: "pending",
        scheduled_at: "2026-06-22T15:00:00.000Z",
        timezone: "America/New_York",
        meeting_link: "https://meet.example.com/techcorp",
        recruiter_name: "Pat Lee",
      },
    ],
    { onConflict: "id" },
  );
  if (interviewsError) throw interviewsError;

  const { error: assignmentsError } = await supabase
    .from("profile_bidder_assignments")
    .upsert(
      [
        {
          organization_id: ORG_ID,
          candidate_profile_id: PROFILE_SAM,
          bidder_id: bidder1Id,
          assigned_by_id: managerId,
        },
        {
          organization_id: ORG_ID,
          candidate_profile_id: PROFILE_RILEY,
          bidder_id: bidder1Id,
          assigned_by_id: managerId,
        },
        {
          organization_id: ORG_ID,
          candidate_profile_id: PROFILE_SAM,
          bidder_id: bidder2Id,
          assigned_by_id: managerId,
        },
      ],
      { onConflict: "candidate_profile_id,bidder_id" },
    );
  if (assignmentsError) throw assignmentsError;

  const { error: notesError } = await supabase
    .from("profiles")
    .update({
      manager_notes:
        "Strong volume on Sam and Riley profiles. Keeps skip reasons accurate.",
    })
    .eq("id", bidder1Id);
  if (notesError) throw notesError;

  console.log("Domain seed complete.");
  console.log("- 3 candidate profiles");
  console.log("- 4 jobs, 5 applications, 4 interviews");
  console.log("- 3 profile-bidder assignments (1 unassigned interview)");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
