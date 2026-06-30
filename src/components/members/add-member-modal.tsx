"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { createMember } from "@/lib/api/members";
import {
  memberRequiresTeam,
  memberRoleLabel,
} from "@/lib/members/members";
import { parseRatePerBidInput, normalizeTelegramUsername } from "@/lib/bidders/bidder";
import { Button } from "@/components/ui/button";
import { User, UserRole, BidderType } from "@/types";
import type { TeamSummary } from "@/types/roster";

const EMPTY_CALLER = {
  phone: "",
  country: "",
  timezone: "",
  linkedinUrl: "",
  mainSkills: "",
  yearsExperience: "",
  managerNotes: "",
};

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  role: "" as UserRole | "",
  teamId: "",
  bidderType: BidderType.INTERNAL as BidderType,
  ratePerBid: "",
  telegramUsername: "",
  ...EMPTY_CALLER,
};

export interface AddMemberModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (member: User, temporaryPassword: string) => void;
  actor: User;
  creatableRoles: UserRole[];
  teams: TeamSummary[];
}

function getAddMemberHint(role: UserRole): string {
  if (role === UserRole.SUPER_ADMIN) {
    return "You can add callers, bidders, managers, and admins.";
  }
  if (role === UserRole.MANAGER) {
    return "New members are added to your team automatically.";
  }
  return "You can add callers, bidders, and managers.";
}

export function AddMemberModal({
  open,
  onClose,
  onCreated,
  actor,
  creatableRoles,
  teams,
}: AddMemberModalProps) {
  const isTeamManager = actor.role === UserRole.MANAGER;
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const managerTeamName = useMemo(() => {
    if (!isTeamManager || !actor.teamId) return null;
    return teams.find((team) => team.id === actor.teamId)?.name ?? "Your team";
  }, [isTeamManager, actor.teamId, teams]);

  const resetForm = useCallback(() => {
    setForm({
      ...EMPTY_FORM,
      role: creatableRoles[0] ?? "",
      teamId: isTeamManager && actor.teamId ? actor.teamId : (teams[0]?.id ?? ""),
    });
    setError(null);
  }, [creatableRoles, teams, isTeamManager, actor.teamId]);

  useEffect(() => {
    if (!open) return;
    resetForm();
  }, [open, resetForm]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, onClose, submitting]);

  if (!open) return null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim()) {
      return;
    }
    if (!form.role || !creatableRoles.includes(form.role)) {
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const payload: Parameters<typeof createMember>[0] = {
        email: form.email,
        firstName: form.firstName,
        lastName: form.lastName,
        role: form.role,
        teamId: memberRequiresTeam(form.role)
          ? isTeamManager && actor.teamId
            ? actor.teamId
            : form.teamId
          : null,
      };

      if (form.role === UserRole.CALLER) {
        payload.caller = {
          phone: form.phone || null,
          country: form.country || null,
          timezone: form.timezone || null,
          linkedinUrl: form.linkedinUrl || null,
          mainSkills: form.mainSkills
            ? form.mainSkills.split(/[,;|]/).map((s) => s.trim()).filter(Boolean)
            : [],
          yearsExperience: form.yearsExperience
            ? Number.parseInt(form.yearsExperience, 10)
            : null,
          managerNotes: form.managerNotes || null,
        };
      }

      if (form.role === UserRole.BIDDER) {
        const ratePerBid =
          form.bidderType === BidderType.EXTERNAL
            ? parseRatePerBidInput(form.ratePerBid)
            : null;
        if (form.bidderType === BidderType.EXTERNAL && ratePerBid == null) {
          setError("Enter a valid rate per apply for external bidders (e.g. 0.07)");
          setSubmitting(false);
          return;
        }
        const telegramUsername =
          form.bidderType === BidderType.EXTERNAL && form.telegramUsername.trim()
            ? normalizeTelegramUsername(form.telegramUsername)
            : null;
        if (
          form.bidderType === BidderType.EXTERNAL &&
          form.telegramUsername.trim() &&
          !telegramUsername
        ) {
          setError("Enter a valid Telegram username (letters, numbers, underscores)");
          setSubmitting(false);
          return;
        }
        payload.bidder = {
          bidderType: form.bidderType,
          ratePerBid,
          telegramUsername,
        };
      }

      const { member, temporaryPassword } = await createMember(payload);
      onCreated(member, temporaryPassword);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create member");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        aria-label="Close add member dialog"
        onClick={onClose}
        disabled={submitting}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-member-title"
        className="relative z-10 max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-xl border border-border bg-surface-elevated p-6 shadow-xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="add-member-title" className="text-lg font-semibold text-content">
              Add a new Member
            </h2>
            <p className="mt-1 text-sm text-content-muted">
              {getAddMemberHint(actor.role)}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close"
            disabled={submitting}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {error ? (
          <p className="mb-4 text-sm text-red-500 dark:text-red-400" role="alert">
            {error}
          </p>
        ) : null}

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-content-muted">
              First name
            </label>
            <input
              required
              value={form.firstName}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, firstName: e.target.value }))
              }
              className="w-full rounded-lg border border-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-content-muted">
              Last name
            </label>
            <input
              required
              value={form.lastName}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, lastName: e.target.value }))
              }
              className="w-full rounded-lg border border-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-content-muted">
              Email
            </label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, email: e.target.value }))
              }
              className="w-full rounded-lg border border-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-content-muted">
              Role
            </label>
            <select
              required
              value={form.role}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  role: e.target.value as UserRole,
                }))
              }
              className="field-select w-full"
            >
              <option value="" disabled>
                Select role
              </option>
              {creatableRoles.map((role) => (
                <option key={role} value={role}>
                  {memberRoleLabel(role)}
                </option>
              ))}
            </select>
          </div>
          {form.role && memberRequiresTeam(form.role) && (
            <div>
              <label className="mb-1 block text-xs font-medium text-content-muted">
                Team
              </label>
              {isTeamManager ? (
                <p className="rounded-lg border border-border bg-surface-muted px-3 py-2 text-sm text-content">
                  {managerTeamName ?? "Your team"}
                </p>
              ) : (
                <select
                  required
                  value={form.teamId}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, teamId: e.target.value }))
                  }
                  className="field-select w-full"
                >
                  {teams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {form.role === UserRole.BIDDER && (
            <>
              <div className="sm:col-span-2 lg:col-span-3">
                <p className="text-sm font-medium text-content">Bidder type</p>
                <p className="mt-0.5 text-xs text-content-muted">
                  External bidders can add their own job links and are billed per apply.
                </p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-content-muted">
                  Type
                </label>
                <select
                  value={form.bidderType}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      bidderType: e.target.value as BidderType,
                    }))
                  }
                  className="field-select w-full"
                >
                  <option value={BidderType.INTERNAL}>Internal</option>
                  <option value={BidderType.EXTERNAL}>External</option>
                </select>
              </div>
              {form.bidderType === BidderType.EXTERNAL && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-content-muted">
                      Rate per apply (USD)
                    </label>
                    <input
                      required
                      inputMode="decimal"
                      value={form.ratePerBid}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, ratePerBid: e.target.value }))
                      }
                      placeholder="0.07"
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-content-muted">
                      Telegram username
                    </label>
                    <input
                      value={form.telegramUsername}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          telegramUsername: e.target.value,
                        }))
                      }
                      placeholder="@username"
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}
            </>
          )}

          {form.role === UserRole.CALLER && (
            <>
              <div className="sm:col-span-2 lg:col-span-3">
                <p className="text-sm font-medium text-content">Caller profile</p>
                <p className="mt-0.5 text-xs text-content-muted">
                  Contact and background — shown in the callers list below.
                </p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-content-muted">
                  Phone
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  placeholder="+1 555 123 4567"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-content-muted">
                  Country
                </label>
                <input
                  value={form.country}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, country: e.target.value }))
                  }
                  placeholder="United States"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-content-muted">
                  Timezone
                </label>
                <input
                  value={form.timezone}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, timezone: e.target.value }))
                  }
                  placeholder="America/New_York"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-content-muted">
                  LinkedIn
                </label>
                <input
                  type="url"
                  value={form.linkedinUrl}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, linkedinUrl: e.target.value }))
                  }
                  placeholder="https://linkedin.com/in/…"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-content-muted">
                  Years of experience
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={form.yearsExperience}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      yearsExperience: e.target.value,
                    }))
                  }
                  placeholder="5"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-content-muted">
                  Main skills
                </label>
                <input
                  value={form.mainSkills}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, mainSkills: e.target.value }))
                  }
                  placeholder="Java, system design, mock interviews"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                />
                <p className="mt-1 text-[11px] text-content-muted">Comma-separated</p>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="mb-1 block text-xs font-medium text-content-muted">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={form.managerNotes}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, managerNotes: e.target.value }))
                  }
                  placeholder="Languages spoken, availability, interview specialties…"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                />
              </div>
            </>
          )}
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Save member"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
