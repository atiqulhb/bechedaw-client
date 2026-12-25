"use client";

import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ListingCard, ListingGridSkeleton } from "@/components/listings/ListingCard";
import { useToast } from "@/components/providers";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { CONDITIONS, DHAKA_AREAS, SORT_OPTIONS } from "@/lib/constants";
import { cn, formatNumber } from "@/lib/format";
import type { Category, Listing, Pagination as PaginationMeta } from "@/lib/types";

interface BrowseParams {
  q: string;
  category: string;
  condition: string;
  minPrice: string;
  maxPrice: string;
  location: string;
  sort: string;
  page: number;
}

interface DraftFilters {
  q: string;
  minPrice: string;
  maxPrice: string;
  location: string;
}

const DEFAULT_SORT = "newest";

function parseParams(sp: URLSearchParams): BrowseParams {
  const sort = sp.get("sort") ?? DEFAULT_SORT;
  return {
    q: sp.get("q") ?? "",
    category: sp.get("category") ?? "",
    condition: sp.get("condition") ?? "",
    minPrice: sp.get("minPrice") ?? "",
    maxPrice: sp.get("maxPrice") ?? "",
    location: sp.get("location") ?? "",
    sort: SORT_OPTIONS.some((option) => option.value === sort) ? sort : DEFAULT_SORT,
    page: Math.max(1, Math.floor(Number(sp.get("page")) || 1)),
  };
}

function toQuery(params: BrowseParams): string {
  const search = buildQuery({
    q: params.q.trim(),
    category: params.category,
    condition: params.condition,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    location: params.location,
    sort: params.sort === DEFAULT_SORT ? "" : params.sort,
    page: params.page > 1 ? params.page : "",
  });
  return search.startsWith("?") ? search.slice(1) : search;
}

function normalizePriceInput(value: string): string {
  return value.replace(/[,\s৳]/g, "").trim();
}

export function BrowseClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const spKey = searchParams.toString();
  const params = useMemo(() => parseParams(new URLSearchParams(spKey)), [spKey]);
  const toast = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Listing[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [draft, setDraft] = useState<DraftFilters>({
    q: params.q,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    location: params.location,
  });
  const resultsRef = useRef<HTMLDivElement>(null);

  // Keep the draft inputs in sync when the URL changes (back/forward, chips, etc.).
  useEffect(() => {
    setDraft({ q: params.q, minPrice: params.minPrice, maxPrice: params.maxPrice, location: params.location });
  }, [params.q, params.minPrice, params.maxPrice, params.location]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<Category[]>("/categories", { auth: false })
      .then((response) => {
        if (!cancelled) setCategories(Array.isArray(response.data) ? response.data : []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const query = buildQuery({
      q: params.q,
      category: params.category,
      condition: params.condition,
      minPrice: params.minPrice,
      maxPrice: params.maxPrice,
      location: params.location,
      sort: params.sort === DEFAULT_SORT ? "" : params.sort,
      page: params.page,
      limit: 12,
    });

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spKey, reloadKey]);

  const navigate = useCallback(
    (next: BrowseParams, scrollToResults = false) => {
      const query = toQuery(next);
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
      if (scrollToResults) {
        window.requestAnimationFrame(() => {
          const node = resultsRef.current;
          if (!node) return;
          const top = node.getBoundingClientRect().top + window.scrollY - 124;
          window.scrollTo({ top: Math.max(top, 0), behavior: "smooth" });
        });
      }
    },
    [pathname, router],
  );

  /** Applies a patch to the URL. Filter changes reset to page 1 unless `page` is given. */
  const applyPatch = useCallback(
    (patch: Partial<BrowseParams>, scrollToResults = false) => {
      navigate({ ...params, page: 1, ...patch }, scrollToResults);
    },
    [navigate, params],
  );

  const clearAll = useCallback(() => {
    router.push(pathname, { scroll: false });
    setMobileOpen(false);
  }, [pathname, router]);

  const submitDraft = useCallback(
    (sourceDraft: DraftFilters, closeMobile = false) => {
      const minPrice = normalizePriceInput(sourceDraft.minPrice);
      const maxPrice = normalizePriceInput(sourceDraft.maxPrice);

      for (const [label, value] of [
        ["minimum", minPrice],
        ["maximum", maxPrice],
      ] as const) {
        if (value && (!/^\d+$/.test(value) || Number(value) < 0)) {
          toast.error(`Enter a valid ${label} price in taka (numbers only).`);
          return;
        }
      }
      if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
        toast.error("Minimum price cannot be greater than maximum price.");
        return;
      }

      applyPatch({
        q: sourceDraft.q.trim(),
        minPrice: minPrice ? String(Math.floor(Number(minPrice))) : "",
        maxPrice: maxPrice ? String(Math.floor(Number(maxPrice))) : "",
        location: sourceDraft.location,
      });
      if (closeMobile) setMobileOpen(false);
    },
    [applyPatch, toast],
  );

  const activeCategory = categories.find((category) => category.slug === params.category);
  const activeCondition = CONDITIONS.find((condition) => condition.value === params.condition);
  const activeSort = SORT_OPTIONS.find((option) => option.value === params.sort);

  const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (params.q) activeChips.push({ key: "q", label: `“${params.q}”`, onRemove: () => applyPatch({ q: "" }) });
  if (params.category)
    activeChips.push({
      key: "category",
      label: activeCategory?.name ?? params.category,
      onRemove: () => applyPatch({ category: "" }),
    });
  if (params.condition)
    activeChips.push({
      key: "condition",
      label: activeCondition?.label ?? params.condition,
      onRemove: () => applyPatch({ condition: "" }),
    });
  if (params.minPrice || params.maxPrice) {
    const label =
      params.minPrice && params.maxPrice
        ? `৳${formatNumber(Number(params.minPrice))} – ৳${formatNumber(Number(params.maxPrice))}`
        : params.minPrice
          ? `From ৳${formatNumber(Number(params.minPrice))}`
          : `Up to ৳${formatNumber(Number(params.maxPrice))}`;
    activeChips.push({ key: "price", label, onRemove: () => applyPatch({ minPrice: "", maxPrice: "" }) });
  }
  if (params.location)
    activeChips.push({ key: "location", label: params.location, onRemove: () => applyPatch({ location: "" }) });
  const filterCount = activeChips.length;

  const hasAnyFilter = filterCount > 0 || params.sort !== DEFAULT_SORT;
  const locationOptions = useMemo(() => {
    const set = new Set<string>(DHAKA_AREAS);
    if (params.location) set.add(params.location);
    if (draft.location) set.add(draft.location);
    return [...set];
  }, [params.location, draft.location]);

  const filterPanelProps = {
    categories,
    params,
    draft,
    setDraft,
    locationOptions,
    onApply: (nextDraft: DraftFilters) => submitDraft(nextDraft),
    onApplyField: (patch: Partial<BrowseParams>) => applyPatch(patch),
    onClear: clearAll,
  };

  return (
    <div className="container-page py-8 lg:py-10">
      {/* Page intro */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Marketplace</p>
          <h1 className="mt-1 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
            {activeCategory ? activeCategory.name : "Browse listings"}
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
            {activeCategory
              ? activeCategory.description
              : "Verified sellers, human-reviewed listings and protected payments. Filter by category, budget, condition or neighbourhood to find your next good thing."}
          </p>
        </div>
        {hasAnyFilter ? (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-line bg-paper px-4 py-2 text-[13px] font-bold text-forest transition hover:border-forest sm:self-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset everything
          </button>
        ) : null}
      </div>

      <div className="grid items-start gap-7 lg:grid-cols-[270px_minmax(0,1fr)]">
        {/* Desktop filter rail */}
        <aside className="hidden lg:block">
          <div className="lg:sticky lg:top-[124px]">
            <FiltersPanel {...filterPanelProps} />
          </div>
        </aside>

        <div className="min-w-0" ref={resultsRef}>
          {/* Toolbar */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-4 py-3 shadow-paper">
            <p className="text-sm text-muted">
              {loading ? (
                "Finding listings…"
              ) : pagination ? (
                <>
                  <span className="font-bold text-ink">{formatNumber(pagination.total)}</span>{" "}
                  {pagination.total === 1 ? "listing" : "listings"} found
                </>
              ) : (
                "Listings"
              )}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-forest/20 px-4 text-[13px] font-bold text-forest transition hover:bg-forest-50 lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" /> Filters
                {filterCount > 0 ? (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-forest px-1.5 text-[11px] font-bold text-ivory">
                    {filterCount}
                  </span>
                ) : null}
              </button>
              <label htmlFor="browse-sort" className="sr-only">
                Sort listings
              </label>
              <select
                id="browse-sort"
                value={params.sort}
                onChange={(event) => applyPatch({ sort: event.target.value }, false)}
                className="select h-10 w-auto min-w-[165px] rounded-full py-0 pr-9 text-[13px] font-bold"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active filter chips */}
          {activeChips.length > 0 ? (
            <div className="mb-5 flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-forest-50 px-3 py-1.5 text-[12.5px] font-bold text-forest transition hover:border-forest hover:bg-forest hover:text-ivory"
                  aria-label={`Remove filter ${chip.label}`}
                >
                  {chip.label}
                  <X className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          ) : null}

          {/* Results */}
          {loading ? (
            <ListingGridSkeleton count={9} className="sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3" />
          ) : error ? (
            <ErrorState
              title="We couldn't load listings"
              message={error}
              onRetry={() => setReloadKey((key) => key + 1)}
            />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Search className="h-7 w-7" />}
              title="No listings match those filters"
              description="Try widening your budget, choosing a different category, or clearing one of the filters above. New items are approved every day."
              action={
                <Button variant="primary" onClick={clearAll}>
                  <RotateCcw className="h-4 w-4" /> Clear all filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
              {pagination && pagination.totalPages > 1 ? (
                <Pagination
                  pagination={pagination}
                  className="mt-8"
                  onPageChange={(page) => applyPatch({ page }, true)}
                />
              ) : null}
            </>
          )}
        </div>
      </div>

      {/* Mobile filters */}
      <Modal
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title="Filter listings"
        description="Narrow things down, then apply."
        size="lg"
      >
        <FiltersPanel {...filterPanelProps} idPrefix="mobile" onApply={(nextDraft) => submitDraft(nextDraft, true)} />
      </Modal>
    </div>
  );
}

interface FiltersPanelProps {
  categories: Category[];
  params: BrowseParams;
  draft: DraftFilters;
  setDraft: (next: DraftFilters) => void;
  locationOptions: string[];
  onApply: (draft: DraftFilters) => void;
  onApplyField: (patch: Partial<BrowseParams>) => void;
  onClear: () => void;
  idPrefix?: string;
}

function FiltersPanel({
  categories,
  params,
  draft,
  setDraft,
  locationOptions,
  onApply,
  onApplyField,
  onClear,
  idPrefix,
}: FiltersPanelProps) {
  const autoId = useId();
  const prefix = `${idPrefix ?? "side"}-${autoId}`;
  const hasActive = Boolean(
    params.q || params.category || params.condition || params.minPrice || params.maxPrice || params.location,
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onApply(draft);
  };

  return (
    <form onSubmit={handleSubmit} className="card space-y-5 p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-medium text-ink">Filters</h2>
        {hasActive ? (
          <button
            type="button"
            onClick={onClear}
            className="text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
          >
            Clear all
          </button>
        ) : null}
      </div>

      <FieldBlock label="Keyword" htmlFor={`${prefix}-q`}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id={`${prefix}-q`}
            value={draft.q}
            onChange={(event) => setDraft({ ...draft, q: event.target.value })}
            placeholder="e.g. iPhone, study desk…"
            maxLength={100}
            className="input pl-9"
          />
        </div>
      </FieldBlock>

      <fieldset>
        <legend className="label">Category</legend>
        <div className="no-scrollbar max-h-56 space-y-0.5 overflow-y-auto pr-1">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13.5px] font-medium text-ink/85 transition hover:bg-ivory">
            <input
              type="radio"
              name={`${prefix}-category`}
              checked={!params.category}
              onChange={() => onApplyField({ category: "" })}
              className="h-4 w-4 accent-[#17402d]"
            />
            <span className="flex-1">All categories</span>
          </label>
          {categories.map((category) => (
            <label
              key={category._id}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13.5px] font-medium text-ink/85 transition hover:bg-ivory"
            >
              <input
                type="radio"
                name={`${prefix}-category`}
                checked={params.category === category.slug}
                onChange={() => onApplyField({ category: category.slug })}
                className="h-4 w-4 accent-[#17402d]"
              />
              <span className="flex-1 truncate">{category.name}</span>
              <span className="text-[11.5px] tabular-nums text-muted">{category.listingCount ?? 0}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Condition</legend>
        <div className="grid grid-cols-2 gap-1.5">
          {CONDITIONS.map((condition) => {
            const active = params.condition === condition.value;
            return (
              <button
                key={condition.value}
                type="button"
                aria-pressed={active}
                title={condition.hint}
                onClick={() => onApplyField({ condition: active ? "" : condition.value })}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition",
                  active
                    ? "border-forest bg-forest text-ivory"
                    : "border-line bg-paper text-ink/75 hover:border-forest/40 hover:text-forest",
                )}
              >
                {condition.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Price range (৳)</legend>
        <div className="grid grid-cols-2 gap-2">
          <input
            inputMode="numeric"
            aria-label="Minimum price"
            placeholder="Min"
            value={draft.minPrice}
            onChange={(event) => setDraft({ ...draft, minPrice: event.target.value })}
            className="input"
          />
          <input
            inputMode="numeric"
            aria-label="Maximum price"
            placeholder="Max"
            value={draft.maxPrice}
            onChange={(event) => setDraft({ ...draft, maxPrice: event.target.value })}
            className="input"
          />
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {[
            { label: "Under ৳5k", min: "", max: "5000" },
            { label: "৳5k–20k", min: "5000", max: "20000" },
            { label: "৳20k–50k", min: "20000", max: "50000" },
            { label: "৳50k+", min: "50000", max: "" },
          ].map((range) => {
            const active = params.minPrice === range.min && params.maxPrice === range.max;
            return (
              <button
                key={range.label}
                type="button"
                aria-pressed={active}
                onClick={() => onApply({ ...draft, minPrice: range.min, maxPrice: range.max })}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11.5px] font-semibold transition",
                  active
                    ? "border-forest bg-forest text-ivory"
                    : "border-line bg-ivory text-ink/75 hover:border-forest/40 hover:text-forest",
                )}
              >
                {range.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <FieldBlock label="Location" htmlFor={`${prefix}-location`}>
        <select
          id={`${prefix}-location`}
          value={draft.location}
          onChange={(event) => {
            const nextDraft = { ...draft, location: event.target.value };
            setDraft(nextDraft);
            onApply(nextDraft);
          }}
          className="select"
        >
          <option value="">Anywhere in Bangladesh</option>
          {locationOptions.map((area) => (
            <option key={area} value={area}>
              {area}
            </option>
          ))}
        </select>
      </FieldBlock>

      <Button type="submit" className="w-full">
        Apply filters
      </Button>
    </form>
  );
}

function FieldBlock({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">
        {label}
      </label>
      {children}
    </div>
  );
}
