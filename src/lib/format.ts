import type { ListingCondition, ListingStatus, OrderStatus, PaymentStatus, Role, SellerStatus, TransactionStatus } from "./types";

/**
 * Formats a BDT amount using Bangladeshi lakh/crore grouping, e.g. ৳1,45,000.
 */
export function formatTaka(amount: number, options: { compact?: boolean } = {}): string {
  if (!Number.isFinite(amount)) return "৳0";
  if (options.compact) {
    if (amount >= 10000000) return `৳${(amount / 10000000).toFixed(amount % 10000000 === 0 ? 0 : 1)} Cr`;
    if (amount >= 100000) return `৳${(amount / 100000).toFixed(amount % 100000 === 0 ? 0 : 1)} L`;
    if (amount >= 1000) return `৳${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k`;
  }
  return `৳${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(amount))}`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-IN").format(value ?? 0);
}

export function formatDate(value?: string | Date | null, style: "short" | "long" | "datetime" = "short"): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  if (style === "long") {
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  }
  if (style === "datetime") {
    return `${date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${date.toLocaleTimeString(
      "en-US",
      { hour: "numeric", minute: "2-digit" },
    )}`;
  }
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function timeAgo(value?: string | Date | null): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export function monthLabel(month: string): string {
  const [year, m] = month.split("-").map(Number);
  if (!year || !m) return month;
  return new Date(Date.UTC(year, m - 1, 1)).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
}

/** Combines truthy class names. */
export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export const CONDITION_LABELS: Record<ListingCondition, string> = {
  new: "Brand new",
  "like-new": "Like new",
  used: "Gently used",
  refurbished: "Refurbished",
};

export const CONDITION_SHORT: Record<ListingCondition, string> = {
  new: "New",
  "like-new": "Like new",
  used: "Used",
  refurbished: "Refurbished",
};

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  pending: "Under review",
  active: "Live",
  sold: "Sold",
  rejected: "Needs changes",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Awaiting payment",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

export const TRANSACTION_STATUS_LABELS: Record<TransactionStatus, string> = {
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  user: "Buyer",
  seller: "Seller",
};

export const SELLER_STATUS_LABELS: Record<SellerStatus, string> = {
  pending: "Pending approval",
  approved: "Approved seller",
  rejected: "Not approved",
};

export function initials(name?: string | null): string {
  if (!name) return "B";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** Client-side image URL sanity check for previews (the server validates again). */
export function isValidImageUrl(value: string): boolean {
  const trimmed = value.trim();
  return /^https?:\/\/\S+$/i.test(trimmed) || /^\/\S+$/.test(trimmed);
}

/** Ensures a URL returned by the API (path or absolute) can be used in href/src. */
export function absoluteUrl(url?: string | null): string {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const base = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}
