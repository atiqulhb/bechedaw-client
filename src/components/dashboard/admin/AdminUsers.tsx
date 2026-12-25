"use client";

import {
  ArrowRight,
  Ban,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  TriangleAlert,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Tabs } from "@/components/dashboard/Tabs";
import { PageHeading } from "@/components/dashboard/ui";
import { useToast } from "@/components/providers";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { Input } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { cn, formatDate, formatNumber, formatTaka, timeAgo } from "@/lib/format";
import type { AdminUserRow, Pagination as PaginationMeta } from "@/lib/types";

type UserTab = "all" | "active" | "banned" | "seller_applicant";
type UserAction = { type: "ban" | "unban" | "promote"; user: AdminUserRow } | null;

interface UsersResponse {
  items: AdminUserRow[];
  pagination: PaginationMeta;
}

const TABS: Array<{ value: UserTab; label: string }> = [
  { value: "all", label: "All buyers" },
  { value: "active", label: "Active" },
  { value: "seller_applicant", label: "Seller applicants" },
  { value: "banned", label: "Banned" },
];

export function AdminUsers() {
  const toast = useToast();

  const [status, setStatus] = useState<UserTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<AdminUserRow[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [action, setAction] = useState<UserAction>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQuery({ status, q: query, page, limit: 10 });
      const response = await api.get<UsersResponse>(`/admin/users${qs}`);
      setItems(response.data.items ?? []);
      setPagination(response.data.pagination ?? null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [status, query, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const runAction = async () => {
    if (!action || actionLoading) return;
    const { type, user } = action;
    setActionLoading(true);
    try {
      let message: string | undefined;
      if (type === "promote") {
        const response = await api.patch<null>(`/admin/users/${user.id}/promote`);
        message = response.message ?? `${user.name} is now a seller.`;
      } else {
        const response = await api.patch<null>(`/admin/users/${user.id}/ban`, { isBanned: type === "ban" });
        message = response.message ?? (type === "ban" ? `${user.name} has been banned.` : `${user.name} has been unbanned.`);
      }
      toast.success(message);
      setAction(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setAction(null);
      setReloadKey((key) => key + 1);
    } finally {
      setActionLoading(false);
    }
  };

  const copy = !action
    ? null
    : action.type === "ban"
      ? {
          title: `Ban ${action.user.name}?`,
          description:
            "The buyer is blocked from signing in to protected features, placing orders, saving to their wishlist and applying to sell. Their order history is kept. You can unban them at any time.",
          confirmLabel: actionLoading ? "Banning…" : "Yes, ban user",
          tone: "danger" as const,
        }
      : action.type === "unban"
        ? {
            title: `Unban ${action.user.name}?`,
            description: "The buyer regains full access to Bechedaw and is notified that their account has been restored.",
            confirmLabel: actionLoading ? "Restoring…" : "Yes, unban user",
            tone: "primary" as const,
          }
        : {
            title: `Promote ${action.user.name} to seller?`,
            description:
              "This skips the normal application queue. The buyer becomes an approved seller immediately, can create listings and their dashboard unlocks. Use this only for sellers you've already verified offline.",
            confirmLabel: actionLoading ? "Promoting…" : "Yes, promote to seller",
            tone: "primary" as const,
          };

  return (
    <div>
      <PageHeading
        title="Buyers"
        description="Search buyer accounts, review their activity, ban bad actors and promote trusted buyers to sellers."
        actions={
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            aria-label="Refresh users"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-paper text-forest transition hover:bg-forest-50"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          tabs={TABS}
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          label="Filter buyer accounts"
        />
        <label className="relative block w-full sm:max-w-[250px]">
          <span className="sr-only">Search buyers</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search name or email…"
            className="h-10 pl-10 pr-9 text-[13px]"
          />
          {searchInput ? (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted transition hover:bg-sand hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </label>
      </div>

      <p className="mb-3 text-[12.5px] leading-relaxed text-muted">
        This list shows buyer accounts only. Approved sellers move to the{" "}
        <Link href="/dashboard/admin/sellers" className="font-bold text-forest underline-offset-2 hover:underline">
          Sellers
        </Link>{" "}
        section and admins aren&apos;t listed here.
      </p>

      {error && items.length > 0 ? (
        <div className="mb-4 rounded-2xl border border-chili/25 bg-chili-100/60 px-4 py-3 text-[13px] font-medium text-chili-600">
          {error}
        </div>
      ) : null}

      {loading && !pagination ? (
        <div className="space-y-3" role="status" aria-label="Loading users">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-36 rounded-2xl" />
          ))}
        </div>
      ) : error && !pagination ? (
        <ErrorState title="We couldn't load users" message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Users className="h-7 w-7" />}
          title={query ? "No buyers match your search" : "No buyers in this view"}
          description={
            query
              ? `Nothing matched “${query}”. Try a different name or email.`
              : status === "banned"
                ? "No banned accounts. Everyone is behaving."
                : status === "seller_applicant"
                  ? "No buyers have a pending seller application right now."
                  : "Buyer accounts will appear here when people register on Bechedaw."
          }
          action={
            query || status !== "all" ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setQuery("");
                  setStatus("all");
                  setPage(1);
                }}
                className="text-sm font-bold text-forest underline-offset-2 hover:underline"
              >
                Show all buyers
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {items.map((user) => (
              <UserRow
                key={user.id}
                user={user}
                onAction={(type) => setAction({ type, user })}
              />
            ))}
          </div>
          {pagination ? (
            <Pagination pagination={pagination} onPageChange={setPage} label="buyers" className="mt-5" />
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={Boolean(action)}
        title={copy?.title ?? ""}
        description={copy?.description ?? ""}
        confirmLabel={copy?.confirmLabel}
        cancelLabel="Cancel"
        tone={copy?.tone ?? "primary"}
        loading={actionLoading}
        onConfirm={runAction}
        onClose={() => {
          if (!actionLoading) setAction(null);
        }}
      >
        {action ? (
          <div className="rounded-2xl border border-line bg-ivory/60 p-3.5">
            <div className="flex items-center gap-2.5">
              <Avatar name={action.user.name} src={action.user.image} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">{action.user.name}</p>
                <p className="truncate text-[12px] text-muted">{action.user.email}</p>
              </div>
            </div>
            <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted">
              {formatNumber(action.user.orderCount ?? 0)} orders · {formatTaka(action.user.totalSpent ?? 0)} spent
              {action.user.sellerStatus === "pending" ? " · has a pending seller application" : ""}
            </p>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

function UserRow({
  user,
  onAction,
}: {
  user: AdminUserRow;
  onAction: (type: "ban" | "unban" | "promote") => void;
}) {
  const pendingApplicant = user.sellerStatus === "pending";
  return (
    <article className={cn("card overflow-hidden", user.isBanned && "border-chili/30")}>
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={user.name} src={user.image} size="md" />
            <div className="min-w-0">
              <Link
                href={`/dashboard/admin/users/${user.id}`}
                className="block truncate font-display text-xl font-medium leading-snug text-ink transition hover:text-forest-700"
              >
                {user.name}
              </Link>
              <p className="truncate text-[12.5px] text-muted">{user.email}</p>
              <p className="mt-0.5 text-[11.5px] text-muted">
                Joined {formatDate(user.createdAt)} · {timeAgo(user.createdAt)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {user.isBanned ? (
              <Badge tone="chili" dot>
                Banned
              </Badge>
            ) : (
              <Badge tone="forest" dot>
                Active
              </Badge>
            )}
            {pendingApplicant ? <Badge tone="marigold">Seller applicant</Badge> : null}
            {user.sellerStatus === "rejected" ? <Badge tone="neutral">Previous application rejected</Badge> : null}
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-line bg-ivory/60 px-3.5 py-2.5">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">Orders</p>
            <p className="mt-0.5 font-display text-xl font-semibold text-ink">{formatNumber(user.orderCount ?? 0)}</p>
          </div>
          <div className="rounded-xl border border-line bg-ivory/60 px-3.5 py-2.5">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">Total spent</p>
            <p className="mt-0.5 font-display text-xl font-semibold text-ink">
              {formatTaka(user.totalSpent ?? 0, { compact: (user.totalSpent ?? 0) >= 100000 })}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-ivory/60 px-3.5 py-2.5 sm:col-span-2">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">Contact</p>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-ink/80">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-forest-600" /> {user.phone || "No phone"}
              </span>
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-forest-600" />
                <span className="truncate">{user.address || "No address"}</span>
              </span>
            </div>
          </div>
        </div>

        {pendingApplicant ? (
          <p className="flex items-start gap-1.5 rounded-xl border border-marigold/30 bg-marigold-100/60 px-3 py-2 text-[12.5px] leading-relaxed text-[#6f4a04]">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> This buyer has applied to become a seller. Review
            their business details and NID in{" "}
            <Link
              href="/dashboard/admin/seller-applications?status=pending"
              className="font-bold underline underline-offset-2"
            >
              seller applications
            </Link>
            .
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
          <Link
            href={`/dashboard/admin/users/${user.id}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-forest px-4 text-[12.5px] font-bold text-ivory transition hover:bg-forest-700"
          >
            View account <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          {!user.isBanned ? (
            <button
              type="button"
              onClick={() => onAction("promote")}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-forest/25 bg-paper px-4 text-[12.5px] font-bold text-forest transition hover:bg-forest-50"
            >
              <Store className="h-3.5 w-3.5" /> Promote to seller
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onAction(user.isBanned ? "unban" : "ban")}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-[12.5px] font-bold transition",
              user.isBanned
                ? "border-forest/25 bg-paper text-forest hover:bg-forest-50"
                : "border-chili/25 bg-paper text-chili hover:bg-chili-100/60",
            )}
          >
            {user.isBanned ? <ShieldCheck className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
            {user.isBanned ? "Unban buyer" : "Ban buyer"}
          </button>
          {pendingApplicant ? (
            <Link
              href="/dashboard/admin/seller-applications?status=pending"
              className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-bold text-forest underline-offset-2 hover:bg-forest-50 hover:underline"
            >
              <UserCheck className="h-3.5 w-3.5" /> Review application
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}
