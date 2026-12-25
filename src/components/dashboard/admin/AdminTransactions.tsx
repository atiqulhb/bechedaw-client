"use client";

import {
  ArrowRight,
  CircleDollarSign,
  Clock,
  CreditCard,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  Search,
  TriangleAlert,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Tabs } from "@/components/dashboard/Tabs";
import { PageHeading, StatCard } from "@/components/dashboard/ui";
import { TransactionStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { Input, Select } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { cn, formatDate, formatNumber, formatTaka, timeAgo } from "@/lib/format";
import type {
  Pagination as PaginationMeta,
  TransactionRow,
  TransactionStatus,
  TransactionSummary,
} from "@/lib/types";

type StatusTab = "all" | TransactionStatus;

interface TransactionsResponse {
  items: TransactionRow[];
  summary: TransactionSummary;
  pagination: PaginationMeta;
}

const STATUS_TABS: Array<{ value: StatusTab; label: string }> = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

const EMPTY_SUMMARY: TransactionSummary = {
  paidVolume: 0,
  paidCount: 0,
  refundedVolume: 0,
  refundedCount: 0,
  pendingCount: 0,
  failedCount: 0,
};

export function AdminTransactions() {
  const [status, setStatus] = useState<StatusTab>("all");
  const [method, setMethod] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<TransactionRow[]>([]);
  const [summary, setSummary] = useState<TransactionSummary>(EMPTY_SUMMARY);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Deep links from the order detail page: /dashboard/admin/transactions?q=<orderId>
  useEffect(() => {
    if (typeof window === "undefined") return;
    const initialQ = new URLSearchParams(window.location.search).get("q");
    if (initialQ) setSearchInput(initialQ);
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
      const qs = buildQuery({ status, method, q: query, from, to, page, limit: 10 });
      const response = await api.get<TransactionsResponse>(`/admin/transactions${qs}`);
      setItems(response.data.items ?? []);
      setSummary(response.data.summary ?? EMPTY_SUMMARY);
      setPagination(response.data.pagination ?? null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [status, method, query, from, to, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const hasFilters = status !== "all" || Boolean(method) || Boolean(query) || Boolean(from) || Boolean(to);
  const tabs = useMemo(() => STATUS_TABS, []);

  const clearFilters = () => {
    setStatus("all");
    setMethod("");
    setSearchInput("");
    setQuery("");
    setFrom("");
    setTo("");
    setPage(1);
  };

  return (
    <div>
      <PageHeading
        title="Transactions"
        description="Every payment record on Bechedaw — Stripe checkouts and seeded demo payments — with totals across the whole platform."
        actions={
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            aria-label="Refresh transactions"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-paper text-forest transition hover:bg-forest-50"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </button>
        }
      />

      {/* Summary (always platform-wide, unaffected by filters) */}
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Paid volume"
          value={formatTaka(summary.paidVolume, { compact: summary.paidVolume >= 1000000 })}
          hint={`${formatNumber(summary.paidCount)} successful ${summary.paidCount === 1 ? "payment" : "payments"}`}
          icon={CircleDollarSign}
          tone="forest"
        />
        <StatCard
          label="Refunded"
          value={formatTaka(summary.refundedVolume, { compact: summary.refundedVolume >= 1000000 })}
          hint={`${formatNumber(summary.refundedCount)} ${summary.refundedCount === 1 ? "refund" : "refunds"} issued`}
          icon={RotateCcw}
          tone="chili"
        />
        <StatCard
          label="Pending"
          value={formatNumber(summary.pendingCount)}
          hint="Checkout sessions not completed yet"
          icon={Clock}
          tone="marigold"
        />
        <StatCard
          label="Failed"
          value={formatNumber(summary.failedCount)}
          hint="Expired or failed payment attempts"
          icon={TriangleAlert}
          tone="neutral"
        />
      </div>

      <div className="mb-4">
        <Tabs
          tabs={tabs}
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          label="Filter transactions by status"
        />
      </div>

      <div className="mb-5 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_160px_150px_150px]">
        <label className="relative block sm:col-span-2 xl:col-span-1">
          <span className="sr-only">Search transactions</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search transaction ID, order ID or session ID…"
            className="h-11 pl-10 pr-9 text-[13px]"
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
          value={method}
          onChange={(event) => {
            setMethod(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by payment method"
          className="h-11 text-[13px]"
        >
          <option value="">Method: any</option>
          <option value="stripe">Stripe</option>
          <option value="card">Card</option>
          <option value="seed">Seed (demo)</option>
          <option value="bkash">bKash</option>
          <option value="nagad">Nagad</option>
        </Select>
        <label className="block">
          <span className="sr-only">From date</span>
          <Input
            type="date"
            value={from}
            max={to || undefined}
            onChange={(event) => {
              setFrom(event.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className="h-11 text-[13px]"
          />
        </label>
        <label className="block">
          <span className="sr-only">To date</span>
          <Input
            type="date"
            value={to}
            min={from || undefined}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
            aria-label="To date"
            className="h-11 text-[13px]"
          />
        </label>
      </div>

      {error && items.length > 0 ? (
        <div className="mb-4 rounded-2xl border border-chili/25 bg-chili-100/60 px-4 py-3 text-[13px] font-medium text-chili-600">
          {error}
        </div>
      ) : null}

      {loading && !pagination ? (
        <div className="space-y-3" role="status" aria-label="Loading transactions">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="skeleton h-32 rounded-2xl" />
          ))}
        </div>
      ) : error && !pagination ? (
        <ErrorState
          title="We couldn't load transactions"
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="h-7 w-7" />}
          title={hasFilters ? "No transactions match these filters" : "No transactions yet"}
          description={
            hasFilters
              ? "Try a different status, method or date range — or clear the filters to see every payment record."
              : "Payment records appear here as soon as buyers begin checkout. Paid, pending, failed and refunded attempts are all tracked."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                <RotateCcw className="h-4 w-4" /> Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {items.map((txn) => (
              <TransactionCard key={txn.id} txn={txn} />
            ))}
          </div>
          {pagination ? (
            <Pagination pagination={pagination} onPageChange={setPage} label="transactions" className="mt-5" />
          ) : null}
        </>
      )}
    </div>
  );
}

const METHOD_LABELS: Record<string, string> = {
  stripe: "Stripe card",
  card: "Card",
  seed: "Seed (demo)",
  bkash: "bKash",
  nagad: "Nagad",
};

function TransactionCard({ txn }: { txn: TransactionRow }) {
  return (
    <article className="card overflow-hidden">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ivory/70 px-2.5 py-0.5 text-[11px] font-bold text-ink/70">
              <CreditCard className="h-3 w-3" /> {METHOD_LABELS[txn.method] ?? txn.method}
            </span>
            <TransactionStatusBadge status={txn.status} />
            <span className="text-[11.5px] text-muted">
              {formatDate(txn.createdAt, "datetime")} · {timeAgo(txn.createdAt)}
            </span>
          </div>

          <p className="mt-2 truncate font-mono text-[13px] font-bold text-ink" title={txn.transactionId}>
            {txn.transactionId}
          </p>
          <p className="mt-1 truncate text-[13px] text-ink/80">
            <span className="font-semibold">{txn.listingTitle}</span>
          </p>
          <p className="mt-0.5 text-[12.5px] text-muted">
            Order #{txn.orderId.slice(-6).toUpperCase()} · {txn.buyer.name}
            {txn.buyer.email ? ` (${txn.buyer.email})` : ""} → {txn.seller.name}
          </p>
          {txn.providerSessionId ? (
            <p className="mt-1 truncate text-[11.5px] text-muted">
              Session <span className="font-mono text-ink/60">{txn.providerSessionId}</span>
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-col items-stretch justify-between gap-2 border-t border-line/70 pt-3 sm:w-[150px] sm:items-end sm:border-0 sm:pt-0">
          <span className="font-display text-2xl font-semibold tabular-nums text-ink">{formatTaka(txn.amount)}</span>
          <Link
            href={`/dashboard/admin/orders/${txn.orderId}`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-forest/25 bg-paper px-4 text-[12.5px] font-bold text-forest transition hover:bg-forest-50"
          >
            View order <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
