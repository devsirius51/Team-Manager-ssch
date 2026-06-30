"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { updateMemberBidderSettings } from "@/lib/api/members";
import {
  formatRatePerBid,
  normalizeTelegramUsername,
  parseRatePerBidInput,
} from "@/lib/bidders/bidder";
import { Button } from "@/components/ui/button";
import { BidderType, User } from "@/types";

export interface EditBidderModalProps {
  open: boolean;
  member: User | null;
  onClose: () => void;
  onUpdated: (member: User) => void;
}

export function EditBidderModal({
  open,
  member,
  onClose,
  onUpdated,
}: EditBidderModalProps) {
  const [bidderType, setBidderType] = useState<BidderType>(BidderType.INTERNAL);
  const [ratePerBid, setRatePerBid] = useState("");
  const [telegramUsername, setTelegramUsername] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !member) return;
    setBidderType(member.bidderType ?? BidderType.INTERNAL);
    setRatePerBid(
      member.ratePerBid != null ? String(member.ratePerBid) : "",
    );
    setTelegramUsername(member.telegramUsername ?? "");
    setError(null);
  }, [open, member]);

  if (!open || !member) return null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!member) return;
    const rate =
      bidderType === BidderType.EXTERNAL ? parseRatePerBidInput(ratePerBid) : null;
    if (bidderType === BidderType.EXTERNAL && rate == null) {
      setError("Enter a valid rate per apply (e.g. 0.07)");
      return;
    }

    const normalizedTelegram =
      bidderType === BidderType.EXTERNAL && telegramUsername.trim()
        ? normalizeTelegramUsername(telegramUsername)
        : null;
    if (
      bidderType === BidderType.EXTERNAL &&
      telegramUsername.trim() &&
      !normalizedTelegram
    ) {
      setError("Enter a valid Telegram username (letters, numbers, underscores)");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const updated = await updateMemberBidderSettings(member.id, {
        bidderType,
        ratePerBid: rate,
        telegramUsername: normalizedTelegram,
      });
      onUpdated(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update bidder");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        aria-label="Close edit bidder dialog"
        onClick={onClose}
        disabled={submitting}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-md rounded-xl border border-border bg-surface-elevated p-6 shadow-xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-content">Edit bidder</h2>
            <p className="mt-1 text-sm text-content-muted">
              {member.firstName} {member.lastName} · current rate{" "}
              {formatRatePerBid(member.ratePerBid)}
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

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-content-muted">
              Type
            </label>
            <select
              value={bidderType}
              onChange={(e) => setBidderType(e.target.value as BidderType)}
              className="field-select w-full"
            >
              <option value={BidderType.INTERNAL}>Internal</option>
              <option value={BidderType.EXTERNAL}>External</option>
            </select>
          </div>
          {bidderType === BidderType.EXTERNAL && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-content-muted">
                  Rate per apply (USD)
                </label>
                <input
                  required
                  inputMode="decimal"
                  value={ratePerBid}
                  onChange={(e) => setRatePerBid(e.target.value)}
                  placeholder="0.10"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-content-muted">
                  Telegram username
                </label>
                <input
                  value={telegramUsername}
                  onChange={(e) => setTelegramUsername(e.target.value)}
                  placeholder="@username"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                />
              </div>
            </>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Save"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
