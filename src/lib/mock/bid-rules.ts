export interface BidRuleStep {
  title: string;
  body: string;
  substeps?: string[];
  tip?: string;
}

export interface BidRuleSection {
  id: string;
  title: string;
  summary: string;
  /** Short policy bullets */
  rules?: string[];
  /** Detailed numbered workflow */
  steps?: BidRuleStep[];
}

export const BID_RULES: BidRuleSection[] = [
  {
    id: "policy",
    title: "Agency apply policy",
    summary: "What we apply to and what we skip automatically.",
    rules: [
      "Apply only to remote jobs unless a manager explicitly overrides.",
      "On-site and hybrid jobs are skipped automatically — do not apply.",
      "Expired job links are skipped — check posted-date filters daily.",
      "Each job is evaluated per profile; the same job may be eligible for one profile and skipped for another.",
      "Log every application in the system — no shadow tracking in spreadsheets or chat.",
    ],
  },
  {
    id: "extension-setup",
    title: "Install the Apply Capture extension (one-time)",
    summary:
      "Chrome extension that saves full-page screenshots of application forms before and after you submit.",
    steps: [
      {
        title: "Get the extension from your manager",
        body: "The team uses the Agency Apply Capture Chrome extension. Your manager or admin will share the built extension folder or installation instructions.",
        substeps: [
          "Open Chrome and go to chrome://extensions",
          "Turn on Developer mode (top right)",
          "Click Load unpacked and select the extension dist folder",
          "Pin the extension icon to your toolbar for quick access",
        ],
      },
      {
        title: "Sign in to the web app in the same Chrome profile",
        body: "The extension uses your existing login session — you must be signed in as a bidder in the same Chrome profile where the extension runs.",
        tip: "If captures fail with “not signed in”, open the web app, log in, then reopen the extension popup.",
      },
      {
        title: "Set the web app URL in the extension popup",
        body: "Open the extension popup and confirm Web app URL matches where you work (production URL or http://localhost:3000 for local dev).",
        substeps: [
          "Click the extension icon → check Signed in shows your email or name",
          "Update Web app URL if needed, then reload the extension once",
        ],
      },
    ],
  },
  {
    id: "single-job-apply",
    title: "Apply to one job (full workflow)",
    summary:
      "End-to-end: pick a job, generate a tailored resume, capture proof with the extension, submit on the company site, then mark applied.",
    steps: [
      {
        title: "Open Applications and choose your profile",
        body: "Go to Applications (/jobs). Set the posted-date filter (e.g. Today). In Working as, select the bench profile you are applying with — not All profiles.",
        tip: "You must pick a single profile before Open, Resume, or screenshot columns work for that row.",
      },
      {
        title: "Review the job and mark eligibility",
        body: "Scan the role, company, tech stack, and location. If the job is remote and matches the profile, mark it eligible. If not applying, set a skip reason instead.",
      },
      {
        title: "Open the apply workspace",
        body: "Click Resume in the job row (profile view) or open /jobs/[id]/apply from the Resume link. This page is where you paste the job description, generate the resume, and mark applied.",
        substeps: [
          "Copy the full job description from the company posting into the Job description field",
          "Click Generate resume — this usually takes 60–150 seconds",
          "When ready, click Save for [Company] or Choose save folder once, then save the PDF",
        ],
      },
      {
        title: "Use the JD assistant for application questions (optional)",
        body: "On the apply page, the assistant on the right answers form questions (years of experience, cover letter snippets, etc.) based on the profile and job description.",
        substeps: [
          "Type your question and send",
          "Copy the answer from the “Copy into application” box into the company form",
        ],
      },
      {
        title: "Open the company job link and set extension context",
        body: "Back on Applications, click Open in the Link column (with your profile selected). This opens the company site in a new tab and tells the extension which job and profile you are using.",
        tip: "If Apply context in the extension still says “No job selected”, click Open again from the job pool — do not paste the URL manually unless debugging.",
      },
      {
        title: "Fill out the application on the company site",
        body: "Upload the tailored PDF resume you generated. Complete all required fields using assistant answers where helpful.",
      },
      {
        title: "Capture screenshots at every step",
        body: "Multi-page applications need multiple captures. Open the extension on each important screen and click Capture this page — you can save as many screenshots as needed for one job.",
        substeps: [
          "Application step — each page of a multi-step form (personal info, work history, etc.)",
          "Before submit — the filled form right before the final Submit button",
          "After submit — the confirmation or thank-you page",
        ],
        tip: "Capture again after each Next/Continue on multi-page forms — do not rely on a single screenshot.",
      },
      {
        title: "Submit on the company site",
        body: "Click the company’s submit button and complete any confirmation steps.",
      },
      {
        title: "Capture confirmation (recommended)",
        body: "On the thank-you or confirmation page, open the extension again.",
        substeps: [
          "Change Capture type to After submit (confirmation page)",
          "Click Capture this page",
        ],
      },
      {
        title: "Mark as applied in the web app",
        body: "Return to the apply workspace tab. Click Mark as applied. This saves the job description, resume PDF, and updates your pool status.",
        substeps: [
          "You must generate a resume on that page before Mark as applied is enabled",
          "Verify the Screenshot column on Applications shows your capture (click the image icon to preview)",
        ],
      },
    ],
  },
  {
    id: "resume-generator",
    title: "Resume generator",
    summary:
      "Create a tailored PDF resume from a bench profile and a pasted job description — from the apply page or the standalone generator.",
    steps: [
      {
        title: "When to use the generator",
        body: "Use it on every application. You can generate from the per-job apply page (recommended) or from Resume generator (/generate-resume) when preparing resumes outside the pool.",
      },
      {
        title: "Select the correct bench profile",
        body: "Only profiles assigned to you appear in the dropdown. Never generate a resume for a profile you are not assigned to.",
        tip: "The resume uses that profile’s work history, skills, and education — the wrong profile means the wrong identity on the application.",
      },
      {
        title: "Paste the full job description",
        body: "Copy the entire posting from the company site (role, requirements, responsibilities). More detail produces a better tailored resume.",
        substeps: [
          "On the apply page, the description field may pre-fill from a saved draft",
          "Edit or replace it with the text from the live posting before generating",
        ],
      },
      {
        title: "Generate and wait",
        body: "Click Generate resume. The AI analyzes the job, tailors experience bullets, and builds a PDF. Progress usually takes 60–150 seconds — do not close the tab.",
      },
      {
        title: "Download and organize the PDF",
        body: "After generation, use the buttons in the Result panel.",
        substeps: [
          "Choose save folder (once per session) — pick a root folder on your computer",
          "Save for [Company] — creates a company folder and saves the file as ProfileName.pdf",
          "Preview the HTML resume on the right before uploading to the application form",
        ],
        tip: "On the apply page, auto-download is off so you control when each tab saves — important when working multiple jobs at once.",
      },
      {
        title: "Upload the PDF on the company application form",
        body: "Open the saved PDF from your company folder and attach it where the job portal asks for a resume.",
      },
    ],
  },
  {
    id: "multiple-jobs",
    title: "Apply to multiple jobs in one session",
    summary:
      "Batch resume generation across tabs, then work through company sites one by one with captures and mark-applied.",
    steps: [
      {
        title: "Filter the pool for today’s work",
        body: "On Applications, set posted date to Today (or your target period). Select one profile in Working as. Use Eligible or skill filters to narrow the list.",
      },
      {
        title: "Open several apply pages at once",
        body: "For each job you plan to apply to today, click Resume to open /jobs/[id]/apply in a new tab. Open 3–5 tabs — avoid dozens at once so you do not lose track.",
        tip: "Middle-click Resume or Ctrl+click to open tabs in the background while you keep the pool visible.",
      },
      {
        title: "Generate a resume in each tab",
        body: "Work through tabs one at a time (or in parallel if you have bandwidth). In each tab:",
        substeps: [
          "Paste that job’s full description from the company posting",
          "Click Generate resume and wait for completion",
          "Click Choose save folder once on the first tab — later tabs reuse that root",
          "Click Save for [Company] in each tab — each job gets its own company folder and profile-named PDF",
        ],
      },
      {
        title: "Process company applications sequentially",
        body: "For each job, in order:",
        substeps: [
          "From Applications, click Open for that job (sets extension context)",
          "On the company site: upload the PDF from that job’s folder, fill the form",
          "Extension: Before submit capture → submit on company site → After submit capture (optional)",
          "Return to that job’s apply tab → Mark as applied",
          "Confirm Screenshot icon appears on the pool row before moving to the next job",
        ],
      },
      {
        title: "Keep profile and job pairing straight",
        body: "Each tab is tied to one job × one profile. Do not swap resumes between companies. If you use multiple profiles, finish one profile’s batch before switching Working as to another.",
        tip: "Folder names use company (and role) so you can match PDFs to tabs quickly.",
      },
      {
        title: "Close the loop on the pool",
        body: "After each submission, the job should show Applied for that profile. Jobs you skip should have a skip reason. Managers use this for weekly reports — do not leave jobs as Not explored after you have already applied.",
      },
    ],
  },
  {
    id: "screenshots",
    title: "Screenshots & proof captures",
    summary: "What the extension captures, when to capture, and how to view saved proof in the app.",
    steps: [
      {
        title: "What gets captured",
        body: "The extension takes a full-page screenshot (scrolls and stitches the visible page). Files upload to the agency system and link to the current job + profile context.",
      },
      {
        title: "Three capture types — use all that apply",
        body: "Choose the type in the extension popup before each capture. You can capture multiple times per job.",
        substeps: [
          "Application step — each screen while progressing through the form",
          "Before submit (filled form) — final form state before you click Submit",
          "After submit (confirmation page) — thank-you or confirmation screen",
        ],
      },
      {
        title: "View all screenshots in the job pool",
        body: "On Applications (profile view), the Screenshot column shows an image icon with a count badge when multiple captures exist. Click to open the gallery — browse steps in order, zoom, and open images in a new tab.",
        tip: "Managers and admins see the same gallery for your team’s captures.",
      },
      {
        title: "When context is missing",
        body: "If the extension shows No job selected, go back to Applications, select your profile, and click Open on that job’s link again. Then retry capture.",
      },
      {
        title: "Pages you cannot capture",
        body: "Chrome blocks screenshots on internal browser pages (chrome://, edge://, extension pages). Always capture on the company’s application URL.",
      },
    ],
  },
  {
    id: "daily-workflow",
    title: "Daily pool workflow",
    summary: "How to work through the job pool each day.",
    steps: [
      {
        title: "Start with filters",
        body: "Open Applications. Set posted date to Today (GMT+9). Pick your profile in Working as.",
      },
      {
        title: "Scan, then drill in",
        body: "Use All jobs / Eligible tabs to scan. Switch to profile-specific tabs (Applied, Not explored) to update statuses.",
      },
      {
        title: "Apply in batches",
        body: "Follow the multiple-jobs workflow above. Mark Applied immediately after each real submission.",
      },
      {
        title: "End of day check",
        body: "No job you submitted should still show Not explored. Skipped jobs should have a reason. Screenshots should exist for applied jobs when possible.",
      },
    ],
  },
  {
    id: "profiles",
    title: "Multiple profiles",
    summary: "Working with more than one assigned bench profile.",
    rules: [
      "Only use profiles assigned to you.",
      "Never apply the same profile to the same job twice.",
      "Do not apply two different profiles to the same job unless your manager approves.",
      "Match tech stack to profile skills; use skip reason No matching profile when unsure.",
      "Generate a separate resume per profile per job — identities must not mix.",
    ],
  },
  {
    id: "skip-reasons",
    title: "Skip reasons",
    summary: "When and how to mark jobs as skipped.",
    rules: [
      "Use built-in skip reasons first: on-site, hybrid, expired, already applied, no matching profile.",
      "Add custom skip reasons from the dropdown when needed — they are shared with the team.",
      "Skip reasons on not-applied jobs help managers review your weekly report.",
      "Policy skips (on-site, hybrid, expired) cannot be overridden by bidders.",
    ],
  },
  {
    id: "external-bidders",
    title: "External bidders",
    summary: "If you are an external contractor bidder.",
    rules: [
      "You can add your own job links from Applications → Add job links (skill + URL list).",
      "You also see team links added by your manager — use the Link source filter: All / My links / Team links.",
      "Billing is per applied job only (not for adding links). Your rate is set by your manager.",
      "Keep your Telegram username up to date in Members so managers can reach you.",
    ],
  },
  {
    id: "review",
    title: "Reports",
    summary: "What managers look at each week.",
    rules: [
      "Applied jobs — count of submissions logged in the period.",
      "Interviews scheduled — interviews whose scheduled date falls in the period.",
      "Offered jobs — won offers recorded in the period.",
      "Use preset date ranges or custom from/to. Switch profiles to see each identity separately.",
    ],
  },
];

export const BID_RULES_UPDATED_AT = "2026-06-21";
