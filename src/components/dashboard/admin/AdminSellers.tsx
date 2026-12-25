"use client";

import { ArrowRight, Ban, RefreshCw, Search, ShieldCheck, Store, TriangleAlert, Users, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Tabs } from "@/components/dashboard/Tabs";
import { PageHeading } from "@/components/dashboard/ui";
import { useToast } from "@/components/providers";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, SellerStatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { Input } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { cn, formatDate, formatNumber, formatTaka, timeAgo } from "@/lib/format";
import type { AdminUserRow, Pagination as PaginationMeta } from "@/lib/types";

type SellerTab = "all" | "approved" | "pending" | "rejected" | "banned";

interface SellersResponse {
  items: AdminUserRow[];
  pagination: PaginationMeta;
}

const TABS: Array<{ value: SellerTab; label: string }> = [
  { value: "all", label: "All sellers" },
  { value: "approved", label: "Approved" },
  { value: "pending", label: "Pending" },
  { value: "rejected", label: "Rejected" },
  { value: "banned", label: "Suspended" },
];

export function AdminSellers() {
  const toast = useToast();

  const [status, setStatus] = useState<SellerTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<AdminUserRow[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [banTarget, setBanTarget] = useState<AdminUserRow | null>(null);
  const [banLoading, setBanLoading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const initial = new URLSearchParams(window.location.search).get("status");
    if (initial && TABS.some((tab) => tab.value === initial)) setStatus(initial as SellerTab);
  }, []);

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
      const response = await api.get<SellersResponse>(`/admin/sellers${qs}`);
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

  const handleBanToggle = async () => {
    if (!banTarget || banLoading) return;
    const nextBanned = !banTarget.isBanned;
    setBanLoading(true);
    try {
      const response = await api.patch<null>(`/admin/sellers/${banTarget.id}/ban`, { isBanned: nextBanned });
      toast.success(response.message ?? (nextBanned ? "Seller suspended." : "Seller reinstated."));
      setBanTarget(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBanTarget(null);
      setReloadKey((key) => key + 1);
    } finally {
      setBanLoading(false);
    }
  };

  return (
    <div>
      <PageHeading
        title="Sellers"
        description="Every seller account, their verification status, catalogue and sales performance. Suspend accounts that break the rules."
        actions={
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            aria-label="Refresh sellers"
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
          label="Filter sellers"
        />
        <label className="relative block w-full sm:max-w-[250px]">
          <span className="sr-only">Search sellers</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search name, email, business…"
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

      {error && items.length > 0 ? (
        <div className="mb-4 rounded-2xl border border-chili/25 bg-chili-100/60 px-4 py-3 text-[13px] font-medium text-chili-600">
          {error}
        </div>
      ) : null}

      {loading && !pagination ? (
        <div className="space-y-3" role="status" aria-label="Loading sellers">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-44 rounded-2xl" />
          ))}
        </div>
      ) : error && !pagination ? (
        <ErrorState title="We couldn't load sellers" message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Store className="h-7 w-7" />}
          title={query ? "No sellers match your search" : "No sellers in this view"}
          description={
            query
              ? `Nothing matched “${query}”. Try a different name, business or email.`
              : "Sellers appear here once applications are approved or an admin promotes a buyer."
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
                Show all sellers
              </button>
            ) : (
              <ButtonLink href="/dashboard/admin/seller-applications" variant="outline">
                <ShieldCheck className="h-4 w-4" /> Review applications
              </ButtonLink>
            )
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {items.map((seller) => (
              <SellerRow key={seller.id} seller={seller} onToggleBan={() => setBanTarget(seller)} />
            ))}
          </div>
          {pagination ? (
            <Pagination pagination={pagination} onPageChange={setPage} label="sellers" className="mt-5" />
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={Boolean(banTarget)}
        title={banTarget?.isBanned ? "Reinstate this seller?" : "Suspend this seller?"}
        description={
          banTarget?.isBanned
            ? "The seller regains access to their dashboard and their active listings become visible in the marketplace again. They are notified of the change."
            : "The seller is signed out of protected actions, their listings are hidden from buyers and they cannot create or edit listings. Existing buyers and orders are preserved. You can reinstate them at any time."
        }
        confirmLabel={banLoading ? "Updating…" : banTarget?.isBanned ? "Yes, reinstate seller" : "Yes, suspend seller"}
        cancelLabel="Cancel"
        tone={banTarget?.isBanned ? "primary" : "danger"}
        loading={banLoading}
        onConfirm={handleBanToggle}
        onClose={() => {
          if (!banLoading) setBanTarget(null);
        }}
      >
        {banTarget ? (
          <div className="rounded-2xl border border-line bg-ivory/60 p-3.5">
            <div className="flex items-center gap-2.5">
              <Avatar name={banTarget.name} src={banTarget.image} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">{banTarget.name}</p>
                <p className="truncate text-[12px] text-muted">{banTarget.email}</p>
              </div>
            </div>
            <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted">
              {banTarget.businessName || "No business name"} · {formatNumber(banTarget.activeListings ?? 0)} active
              listings · {formatNumber(banTarget.salesCount ?? 0)} sales
            </p>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

function SellerRow({ seller, onToggleBan }: { seller: AdminUserRow; onToggleBan: () => void }) {
  return (
    <article className={cn("card overflow-hidden", seller.isBanned && "border-chili/30")}>
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={seller.name} src={seller.image} size="md" />
            <div className="min-w-0">
              <Link
                href={`/dashboard/admin/sellers/${seller.id}`}
                className="block truncate font-display text-xl font-medium leading-snug text-ink transition hover:text-forest-700"
              >
                {seller.businessName || seller.name}
              </Link>
              <p className="truncate text-[12.5px] text-muted">
                {seller.name} · {seller.email}
              </p>
              <p className="mt-0.5 text-[11.5px] text-muted">
                Joined {formatDate(seller.createdAt)} · {timeAgo(seller.createdAt)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <SellerStatusBadge status={seller.sellerStatus} />
            {seller.isBanned ? (
              <Badge tone="chili" dot>
                Suspended
              </Badge>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-line bg-ivory/60 px-3.5 py-2.5">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">Listings</p>
            <p className="mt-0.5 font-display text-xl font-semibold text-ink">{formatNumber(seller.listingCount ?? 0)}</p>
            <p className="text-[11.5px] text-muted">
              {formatNumber(seller.activeListings ?? 0)} live · {formatNumber(seller.pendingListings ?? 0)} pending
            </p>
          </div>
          <div className="rounded-xl border border-line bg-ivory/60 px-3.5 py-2.5">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">Sold</p>
            <p className="mt-0.5 font-display text-xl font-semibold text-ink">{formatNumber(seller.soldListings ?? 0)}</p>
            <p className="text-[11.5px] text-muted">marked as sold</p>
          </div>
          <div className="rounded-xl border border-line bg-ivory/60 px-3.5 py-2.5">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">Paid sales</p>
            <p className="mt-0.5 font-display text-xl font-semibold text-ink">{formatNumber(seller.salesCount ?? 0)}</p>
            <p className="text-[11.5px] text-muted">{formatNumber(seller.ordersCount ?? 0)} orders total</p>
          </div>
          <div className="rounded-xl border border-line bg-ivory/60 px-3.5 py-2.5">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">Revenue</p>
            <p className="mt-0.5 font-display text-xl font-semibold text-ink">
              {formatTaka(seller.revenue ?? 0, { compact: (seller.revenue ?? 0) >= 100000 })}
            </p>
            <p className="text-[11.5px] text-muted">paid order value</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
          <Link
            href={`/dashboard/admin/sellers/${seller.id}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-forest px-4 text-[12.5px] font-bold text-ivory transition hover:bg-forest-700"
          >
            View seller profile <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={onToggleBan}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-[12.5px] font-bold transition",
              seller.isBanned
                ? "border-forest/25 bg-paper text-forest hover:bg-forest-50"
                : "border-chili/25 bg-paper text-chili hover:bg-chili-100/60",
            )}
          >
            {seller.isBanned ? <ShieldCheck className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
            {seller.isBanned ? "Reinstate seller" : "Suspend seller"}
          </button>
          {seller.isBanned ? (
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-chili-600">
              <TriangleAlert className="h-3.5 w-3.5" /> Hidden from buyers until reinstated
            </span>
          ) : null}
          <Link
            href={`/dashboard/admin/listings?q=${encodeURIComponent(seller.businessName || seller.name)}`}
            className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-bold text-forest underline-offset-2 hover:bg-forest-50 hover:underline"
          >
            <Users className="h-3.5 w-3.5" /> Find listings
          </Link>
        </div>
      </div>
    </article>
  );
}
