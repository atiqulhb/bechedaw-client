"use client";

import { ExternalLink, MessageSquare, RefreshCw, Search, Star, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Tabs } from "@/components/dashboard/Tabs";
import { PageHeading } from "@/components/dashboard/ui";
import { useToast } from "@/components/providers";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { Input } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Stars } from "@/components/ui/Stars";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { cn, formatDate, formatNumber, timeAgo } from "@/lib/format";
import type { AdminReview, Pagination as PaginationMeta } from "@/lib/types";

type RatingTab = "all" | "5" | "4" | "3" | "2" | "1";

interface ReviewsResponse {
  items: AdminReview[];
  pagination: PaginationMeta;
}

const RATING_TABS: Array<{ value: RatingTab; label: string }> = [
  { value: "all", label: "All ratings" },
  { value: "5", label: "5 stars" },
  { value: "4", label: "4 stars" },
  { value: "3", label: "3 stars" },
  { value: "2", label: "2 stars" },
  { value: "1", label: "1 star" },
];

const MAX_REVIEW_LENGTH = 1000;

export function AdminReviews() {
  const toast = useToast();

  const [rating, setRating] = useState<RatingTab>("all");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const [items, setItems] = useState<AdminReview[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [deleting, setDeleting] = useState<AdminReview | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQuery({ page, limit: 10, rating: rating === "all" ? "" : rating });
      const response = await api.get<ReviewsResponse>(`/admin/reviews${qs}`);
      setItems(response.data.items ?? []);
      setPagination(response.data.pagination ?? null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, rating]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  // Search filters the reviews loaded on the current page (the API only searches one page at a time).
  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return items;
    return items.filter(
      (review) =>
        review.comment.toLowerCase().includes(needle) ||
        review.listingTitle.toLowerCase().includes(needle) ||
        review.reviewer.name.toLowerCase().includes(needle) ||
        review.reviewer.email.toLowerCase().includes(needle) ||
        review.seller.name.toLowerCase().includes(needle) ||
        review.seller.email.toLowerCase().includes(needle),
    );
  }, [items, search]);

  const handleDelete = async () => {
    if (!deleting || deleteLoading) return;
    setDeleteLoading(true);
    try {
      const response = await api.delete<null>(`/admin/reviews/${deleting.id}`);
      toast.success(response.message ?? "Review removed from the platform.");
      setDeleting(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(null);
      setReloadKey((key) => key + 1);
    } finally {
      setDeleteLoading(false);
    }
  };

  const tabs = useMemo(() => RATING_TABS, []);

  return (
    <div>
      <PageHeading
        title="Reviews"
        description="Every rating buyers have left after delivered orders. Remove reviews that contain abuse, spam or personal information."
        actions={
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            aria-label="Refresh reviews"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-paper text-forest transition hover:bg-forest-50"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          tabs={tabs}
          value={rating}
          onChange={(value) => {
            setRating(value);
            setPage(1);
          }}
          label="Filter reviews by rating"
        />
        <label className="relative block w-full sm:max-w-[260px]">
          <span className="sr-only">Search reviews on this page</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Filter this page by reviewer, item…"
            className="h-10 pl-10 pr-9 text-[13px]"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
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
        <div className="space-y-3" role="status" aria-label="Loading reviews">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-40 rounded-2xl" />
          ))}
        </div>
      ) : error && !pagination ? (
        <ErrorState title="We couldn't load reviews" message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-7 w-7" />}
          title={rating === "all" ? "No reviews yet" : `No ${rating}-star reviews`}
          description={
            rating === "all"
              ? "Buyers can leave a review once an order has been delivered. Reviews will show up here for moderation."
              : "Try a different star rating to see more reviews."
          }
          action={
            rating !== "all" ? (
              <Button
                variant="outline"
                onClick={() => {
                  setRating("all");
                  setPage(1);
                }}
              >
                Show all ratings
              </Button>
            ) : undefined
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Search className="h-7 w-7" />}
          title="Nothing on this page matches"
          description={`None of the ${items.length} reviews on this page matched “${search.trim()}”. The filter only searches the current page — clear it or browse other pages.`}
          action={
            <Button variant="outline" onClick={() => setSearch("")}>
              Clear filter
            </Button>
          }
        />
      ) : (
        <>
          {search.trim() ? (
            <p className="mb-3 text-[12.5px] font-semibold text-muted">
              Showing {formatNumber(visible.length)} of {formatNumber(items.length)} reviews on this page
            </p>
          ) : null}
          <div className="space-y-3">
            {visible.map((review) => (
              <ReviewCard key={review.id} review={review} onDelete={() => setDeleting(review)} />
            ))}
          </div>
          {pagination ? (
            <Pagination pagination={pagination} onPageChange={setPage} label="reviews" className="mt-5" />
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this review?"
        description="The review is removed from the platform and stops counting toward the seller's rating. The buyer and seller are not notified automatically. This can't be undone."
        confirmLabel={deleteLoading ? "Deleting…" : "Yes, delete review"}
        cancelLabel="Keep review"
        tone="danger"
        loading={deleteLoading}
        onConfirm={handleDelete}
        onClose={() => {
          if (!deleteLoading) setDeleting(null);
        }}
      >
        {deleting ? (
          <div className="rounded-2xl border border-line bg-ivory/60 p-3.5">
            <div className="flex items-center gap-2">
              <Stars rating={deleting.rating} />
              <span className="text-[12.5px] font-bold text-ink">{deleting.rating}.0</span>
            </div>
            <p className="mt-1.5 font-display text-lg font-medium leading-snug text-ink">{deleting.listingTitle}</p>
            <p className="mt-1 line-clamp-3 text-[12.5px] leading-relaxed text-muted">“{deleting.comment}”</p>
            <p className="mt-1.5 text-[12px] text-muted">
              By {deleting.reviewer.name} · for seller {deleting.seller.name}
            </p>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

function ReviewCard({ review, onDelete }: { review: AdminReview; onDelete: () => void }) {
  const long = review.comment.length > 320;
  return (
    <article className="card overflow-hidden">
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Stars rating={review.rating} />
              <span className="inline-flex items-center gap-1 rounded-full bg-marigold-100 px-2 py-0.5 text-[11px] font-bold text-[#7a5205]">
                <Star className="h-3 w-3 fill-marigold-600 text-marigold-600" /> {review.rating}.0 / 5
              </span>
            </div>
            <p className="mt-1.5 text-[13px] text-muted">
              <span className="font-bold text-ink">{review.reviewer.name}</span>
              {review.reviewer.email ? ` (${review.reviewer.email})` : ""} reviewed{" "}
              <Link
                href={`/listings/${review.listingId}`}
                className="font-bold text-ink underline-offset-2 hover:text-forest hover:underline"
              >
                {review.listingTitle}
              </Link>{" "}
              · seller <span className="font-semibold text-ink/80">{review.seller.name}</span>
            </p>
            <p className="mt-0.5 text-[11.5px] text-muted">
              {formatDate(review.createdAt, "datetime")} · {timeAgo(review.createdAt)}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onDelete}
            className="text-chili hover:bg-chili-100/60"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </Button>
        </div>

        {long ? (
          <details className="group mt-3 rounded-2xl border border-line bg-ivory/60 px-4 py-3">
            <summary className="cursor-pointer text-[13px] font-bold text-forest">
              Read full review ({formatNumber(review.comment.length)} characters)
            </summary>
            <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-ink/85">{review.comment}</p>
          </details>
        ) : (
          <p className="mt-3 rounded-2xl border border-line bg-ivory/60 px-4 py-3 text-[14px] leading-relaxed text-ink/85">
            “{review.comment}”
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line/70 pt-3 text-[12.5px]">
          <Link
            href={`/dashboard/admin/orders/${review.orderId}`}
            className="inline-flex items-center gap-1 font-bold text-forest underline-offset-2 hover:underline"
          >
            View order #{review.orderId.slice(-6).toUpperCase()} <ExternalLink className="h-3 w-3" />
          </Link>
          <Link
            href={`/dashboard/admin/users/${review.reviewer.id}`}
            className="font-bold text-forest underline-offset-2 hover:underline"
          >
            Reviewer account
          </Link>
          <Link
            href={`/dashboard/admin/sellers/${review.seller.id}`}
            className="font-bold text-forest underline-offset-2 hover:underline"
          >
            Seller profile
          </Link>
          <span className="ml-auto text-[11.5px] text-muted">Review ID {review.id.slice(-6)}</span>
        </div>
      </div>
    </article>
  );
}
