"use client";

import { ArrowRight, MessageSquare, RefreshCw, Star } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PageHeading } from "@/components/dashboard/ui";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { Stars } from "@/components/ui/Stars";
import { api, getErrorMessage } from "@/lib/api";
import { cn, formatDate, formatNumber, timeAgo } from "@/lib/format";
import type { MyReview } from "@/lib/types";

function averageRating(reviews: MyReview[]): number {
  if (reviews.length === 0) return 0;
  return reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
}

export function UserReviews() {
  const [reviews, setReviews] = useState<MyReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<MyReview[]>("/reviews/me");
      setReviews(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const average = averageRating(reviews);

  return (
    <div>
      <PageHeading
        title="My reviews"
        description="Ratings and kind words you've shared after delivered orders."
        actions={
          <>
            <ButtonLink href="/dashboard/user/orders" size="md">
              <MessageSquare className="h-4 w-4" /> Orders to review
            </ButtonLink>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              aria-label="Refresh reviews"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-paper text-forest transition hover:bg-forest-50"
            >
              <RefreshCw className={cn("h-4 w-4", loading && reviews.length > 0 && "animate-spin")} />
            </button>
          </>
        }
      />

      {loading && reviews.length === 0 ? (
        <div className="space-y-3" role="status" aria-label="Loading reviews">
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="skeleton h-36 rounded-2xl" />
          ))}
        </div>
      ) : error && reviews.length === 0 ? (
        <ErrorState
          title="We couldn't load your reviews"
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={<Star className="h-7 w-7" />}
          title="You haven't written any reviews yet"
          description="Once an order is delivered, you can rate the seller and share how it went. Honest reviews help the whole community buy with confidence."
          action={<ButtonLink href="/dashboard/user/orders">View my orders</ButtonLink>}
        />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-paper px-5 py-4 shadow-paper">
            <div className="flex items-center gap-3">
              <span className="font-display text-4xl font-semibold leading-none text-ink">{average.toFixed(1)}</span>
              <div>
                <Stars rating={Math.round(average)} size="md" />
                <p className="mt-1 text-[12px] font-semibold text-muted">
                  Average across {formatNumber(reviews.length)} {reviews.length === 1 ? "review" : "reviews"}
                </p>
              </div>
            </div>
            <p className="ml-auto max-w-sm text-[12.5px] leading-relaxed text-muted">
              Reviews are published on the seller&apos;s profile and help surface trusted sellers on Bechedaw.
            </p>
          </div>

          <div className="space-y-3">
            {reviews.map((review) => (
              <article key={review.id} className="card overflow-hidden">
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
                  <Link
                    href={review.listing.id ? `/listings/${review.listing.id}` : "/listings"}
                    className="block h-36 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-sand sm:h-24 sm:w-28"
                  >
                    {review.listing.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={review.listing.image}
                        alt={review.listing.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : null}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Stars rating={review.rating} />
                      <span className="text-[12px] text-muted">
                        {formatDate(review.createdAt)} · {timeAgo(review.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 text-[14px] leading-relaxed text-ink/85">“{review.comment}”</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-2.5">
                      <p className="text-[12.5px] text-muted">
                        For{" "}
                        <Link
                          href={review.listing.id ? `/listings/${review.listing.id}` : "/listings"}
                          className="font-bold text-ink underline-offset-2 hover:text-forest hover:underline"
                        >
                          {review.listing.title}
                        </Link>{" "}
                        · sold by{" "}
                        <span className="font-semibold text-ink/80">
                          {review.seller.businessName || review.seller.name}
                        </span>
                      </p>
                      <Link
                        href={`/dashboard/user/orders/${review.orderId}`}
                        className="inline-flex items-center gap-1 text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
                      >
                        View order <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
