import { redirect } from "next/navigation";

/** Legacy route — queue merged into Interviews with ?filter=needs-action */
export default function InterviewQueueRedirectPage() {
  redirect("/interviews?filter=needs-action");
}
