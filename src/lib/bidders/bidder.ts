import { isManagerLike } from "@/lib/auth/scope";
import { BidderType, User, UserRole } from "@/types";

export function isExternalBidder(
  user: Pick<User, "role" | "bidderType"> | null | undefined,
): boolean {
  return user?.role === UserRole.BIDDER && user.bidderType === BidderType.EXTERNAL;
}

export function canBidderAddJobLinks(
  user: Pick<User, "role" | "bidderType"> | null | undefined,
): boolean {
  return isExternalBidder(user);
}

export function formatRatePerBid(rate: number | null | undefined): string {
  if (rate == null || !Number.isFinite(rate)) return "—";
  return `$${rate.toFixed(2)}`;
}

export function parseRatePerBidInput(raw: string): number | null {
  const trimmed = raw.trim().replace(/^\$/, "");
  if (!trimmed) return null;
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 10000) / 10000;
}

/** Store without leading @; returns null if empty. */
export function normalizeTelegramUsername(
  raw: string | null | undefined,
): string | null {
  if (!raw?.trim()) return null;
  const value = raw.trim().replace(/^@+/, "");
  if (!value) return null;
  if (value.length > 32 || !/^[a-zA-Z0-9_]+$/.test(value)) {
    return null;
  }
  return value;
}

export function formatTelegramUsername(username: string | null | undefined): string {
  if (!username) return "—";
  return `@${username}`;
}

export function telegramProfileUrl(username: string | null | undefined): string | null {
  if (!username) return null;
  return `https://t.me/${username}`;
}
