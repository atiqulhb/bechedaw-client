"use client";

import { ArrowRight, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ListingCard, ListingGridSkeleton } from "@/components/listings/ListingCard";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { Pagination } from "@/components/ui/Pagination";
import { ApiError, api, buildQuery, getErrorMessage } from "@/lib/api";
import { SORT_OPTIONS } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import type { Category, Listing, Pagination as PaginationMeta } from "@/lib/types";

export function CategoryClient() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "";
  const router = useRouter();

  const [category, setCategory] = useState<Category | null>(null);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categoryReload, setCategoryReload] = useState(0);

  const [sort, setSort] = useState<string>("newest");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Listing[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setCategoryLoading(true);
    setCategoryError(null);
    setNotFound(false);
    setSort("newest");
    setPage(1);

    api
      .get<Category>(`/categories/${encodeURIComponent(slug)}`, { auth: false })
      .then((response) => {
        if (cancelled) return;
        setCategory(response.data);
        setCategoryLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setCategoryError(getErrorMessage(err));
        setCategoryLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, categoryReload]);

  useEffect(() => {
    if (!slug || notFound || categoryError) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const query = buildQuery({ category: slug, sort: sort === "newest" ? "" : sort, page, limit: 9 });

    api
      .get<{ items: Listing[]; pagination: PaginationMeta }>(`/listings${query}`, {
        auth: false,
        signal: controller.signal,
      })
      .then((response) => {
        if (controller.signal.aborted) return;
        setItems(Array.isArray(response.data?.items) ? response.data.items : []);
        setPagination(response.data?.pagination ?? null);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(getErrorMessage(err));
        setLoading(false);
      });

    return () => controller.abort();
  }, [slug, sort, page, reloadKey, notFound, categoryError]);

  const changePage = useCallback((nextPage: number) => {
    setPage(nextPage);
    window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  }, []);

  if (categoryLoading) {
    return (
      <div className="container-page py-8 lg:py-10" role="status" aria-label="Loading category">
        <div className="skeleton h-[260px] w-full rounded-[2rem] sm:h-[300px]" />
        <div className="mt-8 mb-5 flex items-center justify-between">
          <div className="skeleton h-5 w-40" />
          <div className="skeleton h-10 w-44 rounded-full" />
        </div>
        <ListingGridSkeleton count={6} className="sm:grid-cols-2 lg:grid-cols-3" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
        <span className="stamp border-forest/25 bg-paper text-forest">Category not found</span>
        <h1 className="mt-5 max-w-xl font-display text-4xl font-medium leading-tight tracking-tight text-ink sm:text-5xl">
          We couldn&apos;t find that category.
        </h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">
          It may have been renamed or retired. Browse all listings instead — or explore another corner of the market.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2.5">
          <ButtonLink href="/listings" size="lg">
            Browse all listings <ArrowRight className="h-4 w-4" />
          </ButtonLink>
          <ButtonLink href="/" variant="outline" size="lg">
            Back to home
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (categoryError || !category) {
    return (
      <div className="container-page py-16">
        <ErrorState
          title="We couldn't load this category"
          message={categoryError ?? "Something went wrong. Please try again."}
          onRetry={() => setCategoryReload((key) => key + 1)}
        />
      </div>
    );
  }

  const total = pagination?.total ?? 0;

  return (
    <div className="pb-4">
      <div className="container-page py-6 lg:py-9">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-[12.5px] font-medium text-muted">
          <Link href="/" className="hover:text-forest">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/listings" className="hover:text-forest">
            Browse
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink/70">{category.name}</span>
        </nav>

        {/* Category hero */}
        <section className="relative overflow-hidden rounded-[2rem] border border-line bg-forest text-ivory shadow-card">
          {category.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={category.image}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-45"
            />
          ) : null}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-forest via-forest/90 to-forest/35 sm:to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.08]"
            style={{ backgroundImage: "radial-gradient(#f7f1e5 1px, transparent 1px)", backgroundSize: "20px 20px" }}
          />
          <div className="relative max-w-2xl px-6 py-10 sm:px-10 sm:py-14">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-marigold">Category</p>
            <h1 className="mt-2 font-display text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl lg:text-[56px]">
              {category.name}
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ivory/80">{category.description}</p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-ivory/20 bg-ivory/10 px-3.5 py-1.5 text-[12.5px] font-semibold text-ivory/90 backdrop-blur-sm">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-marigold" />
              {formatNumber(category.listingCount ?? total)} live listing{(category.listingCount ?? total) === 1 ? "" : "s"} right now
            </div>
          </div>
        </section>

        {/* Toolbar */}
        <div className="mb-5 mt-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            {loading ? (
              "Loading listings…"
            ) : (
              <>
                <span className="font-bold text-ink">{formatNumber(total)}</span>{" "}
                {total === 1 ? "item" : "items"} in {category.name}
              </>
            )}
          </p>
          <div className="flex items-center gap-2">
            <label htmlFor="category-sort" className="sr-only">
              Sort listings
            </label>
            <select
              id="category-sort"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setPage(1);
              }}
              className="select h-10 w-auto min-w-[170px] rounded-full py-0 pr-9 text-[13px] font-bold"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Listings */}
        {loading ? (
          <ListingGridSkeleton count={6} className="sm:grid-cols-2 lg:grid-cols-3" />
        ) : error ? (
          <ErrorState
            title="We couldn't load these listings"
            message={error}
            onRetry={() => setReloadKey((key) => key + 1)}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<RotateCcw className="h-7 w-7" />}
            title={`Nothing in ${category.name} right now`}
            description="Everything here has found a home. Check back soon, or browse other categories in the meantime."
            action={<ButtonLink href="/listings">Browse all listings</ButtonLink>}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
            {pagination && pagination.totalPages > 1 ? (
              <Pagination pagination={pagination} className="mt-8" onPageChange={changePage} />
            ) : null}
          </>
        )}

        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-paper px-5 py-5 shadow-paper sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="font-display text-xl font-medium text-ink">Looking for something specific?</p>
            <p className="mt-0.5 text-sm text-muted">
              Browse every category or let the Bechedaw Assistant hunt it down with you.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push("/listings")}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-forest/25 px-5 text-sm font-semibold text-forest transition hover:bg-forest-50"
          >
            View all listings <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
