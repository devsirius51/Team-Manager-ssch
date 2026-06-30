import { api } from "@/lib/api/client";

export function changePassword(currentPassword: string, newPassword: string) {
  return api<{ ok: true }>("/auth/password", {
    method: "PATCH",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}
