import { redirect } from "next/navigation";

/** Bench list — managers use Bench profiles; others go to team roster */
export default function ProfilesListRedirectPage() {
  redirect("/bench-profiles");
}
