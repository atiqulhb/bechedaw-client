"use client";

import {
  CircleCheck,
  Clock,
  ExternalLink,
  Eye,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Tabs } from "@/components/dashboard/Tabs";
import { PageHeading } from "@/components/dashboard/ui";
import { useToast } from "@/components/providers";
import { ListingStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { cn, CONDITION_LABELS, formatDate, formatNumber, formatTaka, timeAgo } from "@/lib/format";
import type { Category, Listing, ListingStatus, Pagination as PaginationMeta } from "@/lib/types";

type StatusTab = "all" | ListingStatus | "deleted";

interface AdminListingsResponse {
  items: Listing[];
  pagination: PaginationMeta;
}

const STATUS_TABS: Array<{ value: StatusTab; label: string }> = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending review" },
  { value: "active", label: "Active" },
  { value: "sold", label: "Sold" },
  { value: "rejected", label: "Rejected" },
  { value: "deleted", label: "Removed" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "popular", label: "Most viewed" },
];

const QUICK_REASONS = [
  "Photos don't show the actual item. Please upload clear photos of what you're selling.",
  "Description is too vague. Add condition details, what's included and any faults.",
  "Price looks unrealistic for this item. Please review the price.",
  "Listing appears to violate Bechedaw's prohibited items policy.",
];

type PendingAction =
  | { type: "approve" | "unfeature" | "feature" | "delete"; listing: Listing }
  | { type: "reject"; listing: Listing }
  | null;

export function AdminListings() {
  const toast = useToast();

  const [status, setStatus] = useState<StatusTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [featured, setFeatured] = useState<"" | "true" | "false">("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Listing[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [action, setAction] = useState<PendingAction>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);

  /* Initial URL status (e.g. /dashboard/admin/listings?status=pending) without useSearchParams. */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const initial = new URLSearchParams(window.location.search).get("status");
    if (initial && STATUS_TABS.some((tab) => tab.value === initial)) {
      setStatus(initial as StatusTab);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .get<Category[]>("/categories", { auth: false })
      .then((response) => {
        if (!cancelled) setCategories(Array.isArray(response.data) ? response.data : []);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounce the search box into the query used for fetching.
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
      const qs = buildQuery({ status, q: query, category, featured, sort, page, limit: 10 });
      const response = await api.get<AdminListingsResponse>(`/admin/listings${qs}`);
      setItems(response.data.items ?? []);
      setPagination(response.data.pagination ?? null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [status, query, category, featured, sort, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const activeFilters =
    (query ? 1 : 0) + (category ? 1 : 0) + (featured ? 1 : 0) + (sort !== "newest" ? 1 : 0) + (status !== "all" ? 1 : 0);

  const clearFilters = () => {
    setStatus("all");
    setSearchInput("");
    setQuery("");
    setCategory("");
    setFeatured("");
    setSort("newest");
    setPage(1);
  };

  const tabs = useMemo(() => STATUS_TABS.map((tab) => ({ value: tab.value, label: tab.label })), []);

  const openAction = (next: PendingAction) => {
    if (next?.type === "reject") {
      setRejectReason(next.listing.rejectionReason ?? "");
      setRejectError(null);
    }
    setAction(next);
  };

  const closeAction = () => {
    if (actionLoading) return;
    setAction(null);
    setRejectError(null);
  };

  const replaceListing = (updated: Listing) => {
    setItems((current) => {
      const stillMatchesTab =
        status === "all"
          ? !updated.isDeleted
          : status === "deleted"
            ? updated.isDeleted
            : !updated.isDeleted && updated.status === status;
      if (!stillMatchesTab) return current.filter((item) => item.id !== updated.id);
      return current.map((item) => (item.id === updated.id ? { ...item, ...updated } : item));
    });
  };

  const runAction = async () => {
    if (!action || actionLoading) return;
    const { listing } = action;
    setActionLoading(true);

    try {
      if (action.type === "reject") {
        const reason = rejectReason.trim();
        if (reason.length < 5) {
          setRejectError("Give the seller a clear reason (at least 5 characters).");
          setActionLoading(false);
          return;
        }
        const response = await api.patch<Listing>(`/admin/listings/${listing.id}/reject`, { reason });
        replaceListing(response.data);
        toast.success(response.message ?? "Listing rejected and seller notified.");
      } else if (action.type === "approve") {
        const response = await api.patch<Listing>(`/admin/listings/${listing.id}/approve`);
        replaceListing(response.data);
        toast.success(response.message ?? "Listing approved and published.");
      } else if (action.type === "delete") {
        const response = await api.delete<{ id?: string }>(`/admin/listings/${listing.id}`);
        if (status === "deleted" || status === "all") {
          setItems((current) =>
            status === "deleted"
              ? current.map((item) => (item.id === listing.id ? { ...item, isDeleted: true, isFeatured: false } : item))
              : current.filter((item) => item.id !== listing.id),
          );
        } else {
          setItems((current) => current.filter((item) => item.id !== listing.id));
        }
        toast.success(response.message ?? "Listing removed from the marketplace.");
      } else {
        const nextFeatured = action.type === "feature";
        const response = await api.patch<Listing>(`/admin/listings/${listing.id}/feature`, { isFeatured: nextFeatured });
        replaceListing(response.data);
        toast.success(response.message ?? (nextFeatured ? "Listing featured." : "Listing removed from featured."));
      }
      setAction(null);
      setRejectError(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      if (action.type === "reject" && rejectReason.trim().length < 5) {
        setRejectError(getErrorMessage(err));
      } else {
        toast.error(getErrorMessage(err));
        setAction(null);
        setReloadKey((key) => key + 1);
      }
    } finally {
      setActionLoading(false);
    }
  };

  /* ---------------------------- Confirm dialog copy --------------------------- */

  const confirmCopy = useMemo(() => {
    if (!action || action.type === "reject") return null;
    const { listing } = action;
    if (action.type === "approve") {
      return {
        title: "Approve and publish this listing?",
        description:
          "The listing becomes visible to everyone on Bechedaw and the seller is notified. Make sure the photos, description and price follow the marketplace rules.",
        confirmLabel: actionLoading ? "Publishing…" : "Yes, approve & publish",
        tone: "primary" as const,
      };
    }
    if (action.type === "delete") {
      return {
        title: "Remove this listing permanently?",
        description:
          "The listing is hidden from the marketplace and the seller's dashboard, and any unpaid checkout holding it is cancelled. Existing paid orders are preserved. This cannot be undone from the console.",
        confirmLabel: actionLoading ? "Removing…" : "Yes, remove listing",
        tone: "danger" as const,
      };
    }
    if (action.type === "feature") {
      return {
        title: "Feature this listing on the homepage?",
        description: "Featured listings appear in the homepage showcase. You can remove it from featured at any time.",
        confirmLabel: actionLoading ? "Featuring…" : "Yes, feature listing",
        tone: "primary" as const,
      };
    }
    return {
      title: "Remove from featured?",
      description: "The listing stays live but no longer appears in the homepage showcase.",
      confirmLabel: actionLoading ? "Updating…" : "Yes, remove from featured",
      tone: "primary" as const,
    };
  }, [action, actionLoading]);

  return (
    <div>
      <PageHeading
        title="Listing moderation"
        description="Approve new listings, request changes, feature standout items and remove anything that breaks the rules."
        actions={
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            aria-label="Refresh listings"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-paper text-forest transition hover:bg-forest-50"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </button>
        }
      />

      <div className="mb-4">
        <Tabs
          tabs={tabs}
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          label="Filter listings by status"
        />
      </div>

      <div className="mb-5 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_180px_160px_170px]">
        <label className="relative block sm:col-span-2 xl:col-span-1">
          <span className="sr-only">Search listings</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search title, description or location…"
            className="h-11 pl-10 text-[13px]"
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
        <Select
          value={category}
          onChange={(event) => {
            setCategory(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by category"
          className="h-11 text-[13px]"
        >
          <option value="">All categories</option>
          {categories.map((item) => (
            <option key={item._id} value={item._id}>
              {item.name}
            </option>
          ))}
        </Select>
        <Select
          value={featured}
          onChange={(event) => {
            setFeatured(event.target.value as "" | "true" | "false");
            setPage(1);
          }}
          aria-label="Filter by featured status"
          className="h-11 text-[13px]"
        >
          <option value="">Featured: any</option>
          <option value="true">Featured only</option>
          <option value="false">Not featured</option>
        </Select>
        <Select
          value={sort}
          onChange={(event) => {
            setSort(event.target.value);
            setPage(1);
          }}
          aria-label="Sort listings"
          className="h-11 text-[13px]"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>

      {error && items.length > 0 ? (
        <div className="mb-4 rounded-2xl border border-chili/25 bg-chili-100/60 px-4 py-3 text-[13px] font-medium text-chili-600">
          {error}
        </div>
      ) : null}

      {loading && !pagination ? (
        <div className="space-y-3" role="status" aria-label="Loading listings">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-40 rounded-2xl" />
          ))}
        </div>
      ) : error && !pagination ? (
        <ErrorState
          title="We couldn't load listings"
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-7 w-7" />}
          title={activeFilters > 0 ? "No listings match these filters" : "Nothing to moderate"}
          description={
            activeFilters > 0
              ? "Try a different status, category or search term — or clear the filters to see everything."
              : status === "pending"
                ? "The moderation queue is empty. New seller listings will appear here for review."
                : "No listings have been submitted in this view yet."
          }
          action={
            activeFilters > 0 ? (
              <Button variant="outline" onClick={clearFilters}>
                <RotateCcw className="h-4 w-4" /> Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          {loading ? (
            <div className="mb-3 flex items-center gap-2 text-[12.5px] font-semibold text-muted" role="status">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-forest border-t-transparent" />
              Updating results…
            </div>
          ) : null}
          <div className="space-y-3">
            {items.map((listing) => (
              <ModerationCard
                key={listing.id}
                listing={listing}
                onApprove={() => openAction({ type: "approve", listing })}
                onReject={() => openAction({ type: "reject", listing })}
                onFeature={() => openAction({ type: listing.isFeatured ? "unfeature" : "feature", listing })}
                onDelete={() => openAction({ type: "delete", listing })}
              />
            ))}
          </div>
          {pagination ? (
            <Pagination
              pagination={pagination}
              onPageChange={(next) => {
                setPage(next);
                if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              label="listings"
              className="mt-5"
            />
          ) : null}
        </>
      )}

      {/* Reject modal with a reason */}
      <Modal
        open={action?.type === "reject"}
        onClose={closeAction}
        title="Reject this listing?"
        description="The seller is notified with your reason and can edit the listing to resubmit it for review."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={closeAction}
              disabled={actionLoading}
              className="inline-flex h-11 items-center justify-center rounded-full border border-forest/20 px-5 text-sm font-semibold text-forest transition hover:bg-forest-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={runAction}
              disabled={actionLoading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-chili px-5 text-sm font-semibold text-white transition hover:bg-chili-600 disabled:opacity-60"
            >
              {actionLoading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <TriangleAlert className="h-4 w-4" />
              )}
              {actionLoading ? "Rejecting…" : "Reject listing"}
            </button>
          </>
        }
      >
        {action?.type === "reject" ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-ivory/60 p-3">
              <span className="block h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-sand">
                {action.listing.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={action.listing.images[0]} alt="" className="h-full w-full object-cover" />
                ) : null}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-medium text-ink">{action.listing.title}</p>
                <p className="text-[12.5px] text-muted">
                  {formatTaka(action.listing.price)} ·{" "}
                  {action.listing.seller?.name ?? "Seller"}
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="reject-reason" className="label">
                Reason for the seller <span className="text-chili">*</span>
              </label>
              <Textarea
                id="reject-reason"
                rows={4}
                value={rejectReason}
                onChange={(event) => {
                  setRejectReason(event.target.value);
                  setRejectError(null);
                }}
                placeholder="Explain clearly what needs to change — the seller sees this message."
                maxLength={500}
                invalid={Boolean(rejectError)}
              />
              <div className="mt-1.5 flex items-center justify-between gap-3">
                {rejectError ? (
                  <p role="alert" className="text-[12.5px] font-semibold text-chili-600">
                    {rejectError}
                  </p>
                ) : (
                  <span />
                )}
                <span className="text-[12px] tabular-nums text-muted">{rejectReason.trim().length}/500</span>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Quick reasons</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => {
                      setRejectReason(reason);
                      setRejectError(null);
                    }}
                    className="rounded-full border border-line bg-paper px-3 py-1.5 text-left text-[12px] font-semibold text-ink/75 transition hover:border-forest/35 hover:text-forest"
                  >
                    {reason.length > 44 ? `${reason.slice(0, 44)}…` : reason}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Confirm dialog for approve / feature / delete */}
      <ConfirmDialog
        open={Boolean(action && action.type !== "reject")}
        title={confirmCopy?.title ?? ""}
        description={confirmCopy?.description ?? ""}
        confirmLabel={confirmCopy?.confirmLabel}
        cancelLabel="Cancel"
        tone={confirmCopy?.tone ?? "primary"}
        loading={actionLoading}
        onConfirm={runAction}
        onClose={closeAction}
      >
        {action && action.type !== "reject" ? (
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-ivory/60 p-3">
            <span className="block h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-sand">
              {action.listing.images[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={action.listing.images[0]} alt="" className="h-full w-full object-cover" />
              ) : null}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-medium text-ink">{action.listing.title}</p>
              <p className="text-[12.5px] text-muted">
                {formatTaka(action.listing.price)} · {action.listing.category?.name ?? "Uncategorised"}
              </p>
            </div>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

function ModerationCard({
  listing,
  onApprove,
  onReject,
  onFeature,
  onDelete,
}: {
  listing: Listing;
  onApprove: () => void;
  onReject: () => void;
  onFeature: () => void;
  onDelete: () => void;
}) {
  const cover = listing.images[0];
  const deleted = listing.isDeleted;
  const sold = listing.status === "sold";
  const reserved = Boolean(listing.isReserved) && listing.status === "active" && !deleted;
  const canApprove = !deleted && (listing.status === "pending" || listing.status === "rejected") && !reserved;
  const canReject = !deleted && !sold && !reserved;
  const canFeature = !deleted && listing.status === "active";
  const canDelete = !deleted;

  return (
    <article className={cn("card overflow-hidden", deleted && "opacity-80")}>
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
        <Link
          href={`/listings/${listing.id}`}
          className="relative block h-44 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-sand sm:h-28 sm:w-36"
        >
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt={listing.title} className="h-full w-full object-cover" loading="lazy" />
          ) : (
            <span className="flex h-full items-center justify-center text-muted">
              <Tag className="h-6 w-6" />
            </span>
          )}
          {reserved ? (
            <span className="absolute left-2 top-2 rounded-full bg-chili px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white">
              Reserved
            </span>
          ) : null}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <ListingStatusBadge status={listing.status} />
                {listing.isFeatured ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-marigold-100 px-2.5 py-0.5 text-[11px] font-bold text-[#7a5205]">
                    <Star className="h-3 w-3" /> Featured
                  </span>
                ) : null}
                {deleted ? (
                  <span className="rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-bold text-ivory">Removed</span>
                ) : null}
              </div>
              <Link
                href={`/listings/${listing.id}`}
                className="mt-1.5 block font-display text-xl font-medium leading-snug text-ink transition hover:text-forest-700"
              >
                {listing.title}
              </Link>
              <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-muted">
                <span>{listing.category?.name ?? "Uncategorised"}</span>
                <span>·</span>
                <span>{CONDITION_LABELS[listing.condition]}</span>
                <span>·</span>
                <span>{listing.location}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" /> {formatNumber(listing.views)}
                </span>
              </p>
              <p className="mt-1 text-[12px] text-muted">
                Seller{" "}
                <span className="font-semibold text-ink/80">
                  {listing.seller?.businessName || listing.seller?.name || "Unknown"}
                </span>
                {listing.seller && "email" in listing.seller && listing.seller.email ? (
                  <>
                    {" "}
                    · <span className="text-ink/60">{listing.seller.email}</span>
                  </>
                ) : listing.sellerEmail ? (
                  <>
                    {" "}
                    · <span className="text-ink/60">{listing.sellerEmail}</span>
                  </>
                ) : null}
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-semibold tabular-nums text-ink">{formatTaka(listing.price)}</p>
              <p className="mt-0.5 text-[11.5px] text-muted">
                Listed {formatDate(listing.createdAt)} · {timeAgo(listing.createdAt)}
              </p>
            </div>
          </div>

          {listing.rejectionReason && listing.status === "rejected" ? (
            <div className="mt-3 rounded-xl border border-chili/25 bg-chili-100/60 px-3.5 py-2.5">
              <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-chili-600">
                <TriangleAlert className="h-3.5 w-3.5" /> Reason sent to seller
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink/80">{listing.rejectionReason}</p>
            </div>
          ) : null}

          {listing.status === "pending" ? (
            <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-marigold/30 bg-marigold-100/60 px-3 py-2 text-[12.5px] leading-relaxed text-[#6f4a04]">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {listing.rejectionReason
                ? "The seller has edited this listing after a rejection. It's waiting for a fresh review."
                : "Submitted by the seller and waiting for a moderator to review it."}
            </p>
          ) : null}

          {reserved ? (
            <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-chili/20 bg-ivory px-3 py-2 text-[12.5px] leading-relaxed text-ink/75">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-chili" />
              A buyer is checking out right now
              {listing.reservedUntil ? ` (reserved until ${formatDate(listing.reservedUntil, "datetime")})` : ""}.
              Moderation actions are locked until the reservation ends or expires.
            </p>
          ) : null}

          {sold && !deleted ? (
            <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-line bg-ivory/70 px-3 py-2 text-[12.5px] leading-relaxed text-muted">
              <CircleCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-600" /> Sold. This listing is a permanent
              record of the order and can no longer be approved, rejected or featured.
            </p>
          ) : null}

          <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
            {canApprove ? (
              <Button size="sm" onClick={onApprove}>
                <CircleCheck className="h-3.5 w-3.5" /> Approve &amp; publish
              </Button>
            ) : null}
            {canReject ? (
              <Button
                variant="outline"
                size="sm"
                onClick={onReject}
                className="text-chili hover:border-chili/40 hover:bg-chili-100/60"
              >
                <TriangleAlert className="h-3.5 w-3.5" /> Reject…
              </Button>
            ) : null}
            {canFeature ? (
              <Button
                variant={listing.isFeatured ? "subtle" : "outline"}
                size="sm"
                onClick={onFeature}
              >
                <Star className={cn("h-3.5 w-3.5", listing.isFeatured && "fill-marigold-600 text-marigold-600")} />
                {listing.isFeatured ? "Unfeature" : "Feature"}
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              onClick={onDelete}
              disabled={!canDelete}
              className="text-chili hover:bg-chili-100/60"
            >
              <Trash2 className="h-3.5 w-3.5" /> {deleted ? "Removed" : "Remove"}
            </Button>
            <Link
              href={`/listings/${listing.id}`}
              className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-bold text-forest underline-offset-2 hover:bg-forest-50 hover:underline"
            >
              View listing <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
