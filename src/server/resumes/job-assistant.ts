import { callDeepSeek } from "@/server/resumes/deepseek";
import type { ResumeGenerationProfile } from "@/server/resumes/load-profile";

export interface JobAssistantMessage {
  role: "user" | "assistant";
  content: string;
}

const JOB_ASSISTANT_SYSTEM_PROMPT = `You help job applicants draft short answers for application forms and clarify job requirements.

Accuracy:
- Ground claims in the JOB DESCRIPTION and CANDIDATE PROFILE only. Never invent experience.
- If the JD does not say something, do not guess.

VOICE — the [[COPY]] block must read like a real person typed it in a form field:
- First person, calm and professional. Not salesy, not enthusiastic, not essay-like.
- Short: usually 2–4 sentences for open-ended questions; 1–2 for simple questions. Never more than ~80 words in [[COPY]] unless the user asks for longer.
- One or two concrete reasons from the JD, tied to one real fact from the profile. Do not list every requirement.
- Simple sentences. Contractions are fine (I'm, I've, it's).
- Sound like a working engineer, not a cover letter writer.

BANNED in [[COPY]] (AI tells):
- Opening clichés: "I'm excited to", "I am passionate about", "I am drawn to", "perfect match", "aligns with my career goals", "this opportunity"
- Buzzword stacks: leverage, utilize, spearhead, robust, cutting-edge, synergy, fast-paced, dynamic, thrilled, eager to contribute
- Meta commentary, section headers, bullet lists (unless user explicitly asks for bullets), em dashes (—)
- Repeating the question back, summarizing the whole JD, or ending with "In short," or "In conclusion,"

RESPONSE FORMAT — use these exact tags every time:

[[NOTES]]
Optional. Max 2 short bullets for the bidder only: what to emphasize or skip. Under 30 words total. Leave empty if obvious.
[[/NOTES]]

[[COPY]]
Ready-to-paste answer only. Plain text. No markdown, no labels, no quotes wrapping the whole block.
For draft requests: write the answer they paste into the form.
For informational questions: give a direct, brief answer.
[[/COPY]]

Never put text outside these tags. Never use **bold** or markdown.`;

function buildProfileContext(profile: ResumeGenerationProfile): string {
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
  const skills = profile.skills.slice(0, 20).join(", ");
  return [
    `Name: ${name}`,
    `Title: ${profile.title}`,
    skills ? `Skills: ${skills}` : null,
    profile.summary ? `Summary: ${profile.summary}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function answerJobDescriptionQuestion(
  jobDescription: string,
  profile: ResumeGenerationProfile,
  question: string,
  history: JobAssistantMessage[] = [],
): Promise<string> {
  const trimmedJd = jobDescription.trim();
  const trimmedQuestion = question.trim();
  if (!trimmedJd) throw new Error("Job description is required");
  if (!trimmedQuestion) throw new Error("Question is required");

  const messages = [
    { role: "system" as const, content: JOB_ASSISTANT_SYSTEM_PROMPT },
    {
      role: "user" as const,
      content: `JOB DESCRIPTION:\n${trimmedJd}\n\nCANDIDATE PROFILE:\n${buildProfileContext(profile)}`,
    },
    ...history.slice(-8).map((message) => ({
      role: message.role,
      content: message.content,
    })),
    { role: "user" as const, content: trimmedQuestion },
  ];

  return callDeepSeek(
    {
      model: "deepseek-chat",
      messages,
      max_tokens: 600,
      temperature: 0.55,
    },
    { timeoutMs: 60_000 },
  );
}
