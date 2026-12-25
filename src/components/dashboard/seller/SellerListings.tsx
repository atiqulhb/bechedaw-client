"use client";

import {
  CircleCheck,
  Clock,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Tabs } from "@/components/dashboard/Tabs";
import { PageHeading } from "@/components/dashboard/ui";
import { useToast } from "@/components/providers";
import { ListingStatusBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState, Notice } from "@/components/ui/Feedback";
import { Input } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Modal";
import { api, getErrorMessage } from "@/lib/api";
import { cn, formatDate, formatNumber, formatTaka, LISTING_STATUS_LABELS, timeAgo } from "@/lib/format";
import type { Listing, ListingStatus } from "@/lib/types";

type ListingTab = "all" | ListingStatus;

export function SellerListings() {
  const toast = useToast();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [tab, setTab] = useState<ListingTab>("all");
  const [query, setQuery] = useState("");
  const [deleting, setDeleting] = useState<Listing | null>(null);
  const [deletePending, setDeletePending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<Listing[]>("/seller/listings");
      setListings(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const counts = useMemo(() => {
    const result: Record<ListingTab, number> = { all: listings.length, active: 0, pending: 0, rejected: 0, sold: 0 };
    for (const listing of listings) result[listing.status] += 1;
    return result;
  }, [listings]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return listings.filter((listing) => {
      if (tab !== "all" && listing.status !== tab) return false;
      if (!needle) return true;
      return (
        listing.title.toLowerCase().includes(needle) ||
        (listing.category?.name ?? "").toLowerCase().includes(needle) ||
        listing.location.toLowerCase().includes(needle)
      );
    });
  }, [listings, tab, query]);

  const tabs: Array<{ value: ListingTab; label: string; count: number }> = [
    { value: "all", label: "All", count: counts.all },
    { value: "active", label: LISTING_STATUS_LABELS.active, count: counts.active },
    { value: "pending", label: LISTING_STATUS_LABELS.pending, count: counts.pending },
    { value: "rejected", label: LISTING_STATUS_LABELS.rejected, count: counts.rejected },
    { value: "sold", label: LISTING_STATUS_LABELS.sold, count: counts.sold },
  ];

  const handleDelete = async () => {
    if (!deleting || deletePending) return;
    setDeletePending(true);
    try {
      const response = await api.delete<{ id: string }>(`/seller/listings/${deleting.id}`);
      setListings((current) => current.filter((listing) => listing.id !== deleting.id));
      toast.success(response.message ?? "Listing deleted.");
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(null);
      setReloadKey((key) => key + 1);
    } finally {
      setDeletePending(false);
    }
  };

  return (
    <div>
      <PageHeading
        title="My listings"
        description="Track moderation, edit details and remove items you no longer want to sell."
        actions={
          <>
            <ButtonLink href="/dashboard/seller/listings/create" size="md">
              <Plus className="h-4 w-4" /> Create listing
            </ButtonLink>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              aria-label="Refresh listings"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-paper text-forest transition hover:bg-forest-50"
            >
              <RefreshCw className={cn("h-4 w-4", loading && listings.length > 0 && "animate-spin")} />
            </button>
          </>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs tabs={tabs} value={tab} onChange={setTab} label="Filter listings by status" />
        <label className="relative block w-full sm:max-w-[240px]">
          <span className="sr-only">Search listings</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by title, category…"
            className="h-10 pl-10 text-[13px]"
          />
        </label>
      </div>

      {loading && listings.length === 0 ? (
        <div className="space-y-3" role="status" aria-label="Loading listings">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="skeleton h-36 rounded-2xl" />
          ))}
        </div>
      ) : error && listings.length === 0 ? (
        <ErrorState
          title="We couldn't load your listings"
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : listings.length === 0 ? (
        <EmptyState
          icon={<Tag className="h-7 w-7" />}
          title="You haven't listed anything yet"
          description="Create your first listing with clear photos and honest details. An admin reviews every listing before it goes live — usually within a day."
          action={
            <ButtonLink href="/dashboard/seller/listings/create">
              <Plus className="h-4 w-4" /> Create your first listing
            </ButtonLink>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-7 w-7" />}
          title="No listings here"
          description={
            query.trim()
              ? `Nothing matched “${query.trim()}”. Try a different search or clear the filters.`
              : `You have no listings in “${tab === "all" ? "All" : LISTING_STATUS_LABELS[tab as ListingStatus]}” right now.`
          }
          action={
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setTab("all");
              }}
              className="text-sm font-bold text-forest underline-offset-2 hover:underline"
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((listing) => (
            <SellerListingRow
              key={listing.id}
              listing={listing}
              onDelete={() => setDeleting(listing)}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title={deleting?.status === "sold" ? "Remove this sold listing?" : "Delete this listing?"}
        description={
          deleting?.status === "sold"
            ? "The listing will be hidden from your dashboard. Existing order records and receipts are preserved."
            : "The listing will be removed from the marketplace and your dashboard. If a buyer is currently checking out, you'll need to wait until their reservation ends."
        }
        confirmLabel={deletePending ? "Deleting…" : "Yes, delete listing"}
        cancelLabel="Keep listing"
        tone="danger"
        loading={deletePending}
        onConfirm={handleDelete}
        onClose={() => {
          if (!deletePending) setDeleting(null);
        }}
      >
        {deleting ? (
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-ivory/60 p-3">
            <span className="block h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-sand">
              {deleting.images[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={deleting.images[0]} alt="" className="h-full w-full object-cover" />
              ) : null}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-medium text-ink">{deleting.title}</p>
              <p className="text-[12.5px] text-muted">{formatTaka(deleting.price)}</p>
            </div>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

function SellerListingRow({ listing, onDelete }: { listing: Listing; onDelete: () => void }) {
  const sold = listing.status === "sold";
  const reserved = Boolean(listing.isReserved) && listing.status === "active";
  const canEdit = !sold && !reserved;
  const cover = listing.images[0];
  const categoryName = listing.category?.name ?? "Uncategorised";

  return (
    <article className="card overflow-hidden">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
        <Link
          href={canEdit ? `/dashboard/seller/listings/${listing.id}/edit` : `/listings/${listing.id}`}
          className="relative block h-40 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-sand sm:h-28 sm:w-36"
        >
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt={listing.title} className="h-full w-full object-cover" loading="lazy" />
          ) : null}
          {reserved ? (
            <span className="absolute left-2 top-2 rounded-full bg-chili px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white">
              Reserved
            </span>
          ) : null}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              {listing.status === "active" ? (
                <Link
                  href={`/listings/${listing.id}`}
                  className="font-display text-xl font-medium leading-snug text-ink transition hover:text-forest-700"
                >
                  {listing.title}
                </Link>
              ) : (
                <Link
                  href={canEdit ? `/dashboard/seller/listings/${listing.id}/edit` : `/listings/${listing.id}`}
                  className="font-display text-xl font-medium leading-snug text-ink transition hover:text-forest-700"
                >
                  {listing.title}
                </Link>
              )}
              <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-muted">
                <span>{categoryName}</span>
                <span>·</span>
                <span>{listing.location}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" /> {formatNumber(listing.views)} views
                </span>
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-semibold tabular-nums text-ink">{formatTaka(listing.price)}</p>
              <div className="mt-1 flex flex-wrap items-center justify-end gap-1.5">
                <ListingStatusBadge status={listing.status} />
                {listing.isFeatured ? (
                  <span className="rounded-full bg-marigold-100 px-2.5 py-0.5 text-[11px] font-bold text-[#7a5205]">
                    Featured
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {listing.status === "pending" ? (
            <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-marigold/30 bg-marigold-100/60 px-3 py-2 text-[12.5px] leading-relaxed text-[#6f4a04]">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {listing.rejectionReason
                ? "You edited this listing after changes were requested. It's back in the queue for admin review."
                : "Submitted and waiting for admin review. It becomes public as soon as it's approved."}
            </p>
          ) : null}

          {listing.status === "rejected" ? (
            <div className="mt-3 rounded-xl border border-chili/25 bg-chili-100/60 px-3.5 py-2.5">
              <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-chili-600">
                <TriangleAlert className="h-3.5 w-3.5" /> Changes requested by an admin
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink/80">
                {listing.rejectionReason || "Review the details and photos, update anything that needs fixing and resubmit."}
              </p>
            </div>
          ) : null}

          {reserved ? (
            <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-chili/20 bg-ivory px-3 py-2 text-[12.5px] leading-relaxed text-ink/75">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-chili" />
              A buyer is checking out right now
              {listing.reservedUntil ? ` (reserved until ${formatDate(listing.reservedUntil, "datetime")})` : ""}. Editing
              and deleting are locked until the reservation ends.
            </p>
          ) : null}

          {sold ? (
            <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-line bg-ivory/70 px-3 py-2 text-[12.5px] leading-relaxed text-muted">
              <CircleCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-600" />
              Sold and locked as a record of the sale. Manage the order from your sales page.
            </p>
          ) : null}

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
            <p className="text-[12px] text-muted">
              Updated {formatDate(listing.updatedAt)} · {timeAgo(listing.updatedAt)}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {listing.status === "active" && !reserved ? (
                <Link
                  href={`/listings/${listing.id}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-bold text-forest transition hover:bg-forest-50"
                >
                  <Eye className="h-3.5 w-3.5" /> View live
                </Link>
              ) : null}
              {canEdit ? (
                <ButtonLink
                  href={`/dashboard/seller/listings/${listing.id}/edit`}
                  variant={listing.status === "rejected" ? "primary" : "outline"}
                  size="sm"
                >
                  <Pencil className="h-3.5 w-3.5" /> {listing.status === "rejected" ? "Edit & resubmit" : "Edit"}
                </ButtonLink>
              ) : (
                <span
                  title={sold ? "Sold listings are locked" : "Locked while a buyer is checking out"}
                  className="inline-flex h-9 cursor-not-allowed items-center gap-1.5 rounded-full border border-line px-4 text-[13px] font-semibold text-muted opacity-60"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </span>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={onDelete}
                disabled={reserved}
                title={reserved ? "Locked while a buyer is checking out" : undefined}
                className="text-chili hover:bg-chili-100/60"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
