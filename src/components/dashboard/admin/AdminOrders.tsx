"use client";

import { ArrowRight, Package, RefreshCw, RotateCcw, Search, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Tabs } from "@/components/dashboard/Tabs";
import { PageHeading } from "@/components/dashboard/ui";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { Input, Select } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { cn, formatDate, formatTaka, timeAgo } from "@/lib/format";
import type { Order, OrderStatus, Pagination as PaginationMeta } from "@/lib/types";

type StatusTab = "all" | OrderStatus;

interface OrdersResponse {
  items: Order[];
  pagination: PaginationMeta;
}

const STATUS_TABS: Array<{ value: StatusTab; label: string }> = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

const PAYMENT_OPTIONS = [
  { value: "all", label: "Payment: any" },
  { value: "unpaid", label: "Unpaid" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

export function AdminOrders() {
  const [status, setStatus] = useState<StatusTab>("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Deep links like /dashboard/admin/orders?q=buyer@email.com from the user detail page.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const initialQ = params.get("q");
    if (initialQ) setSearchInput(initialQ);
    const initialStatus = params.get("status");
    if (initialStatus && STATUS_TABS.some((tab) => tab.value === initialStatus)) {
      setStatus(initialStatus as StatusTab);
    }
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
      const qs = buildQuery({
        status,
        paymentStatus,
        q: query,
        from,
        to,
        page,
        limit: 10,
      });
      const response = await api.get<OrdersResponse>(`/admin/orders${qs}`);
      setItems(response.data.items ?? []);
      setPagination(response.data.pagination ?? null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [status, paymentStatus, query, from, to, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const hasFilters =
    status !== "all" || paymentStatus !== "all" || Boolean(query) || Boolean(from) || Boolean(to);

  const clearFilters = () => {
    setStatus("all");
    setPaymentStatus("all");
    setSearchInput("");
    setQuery("");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const tabs = useMemo(() => STATUS_TABS, []);

  return (
    <div>
      <PageHeading
        title="Orders"
        description="Every order on the marketplace. Open an order to see payment attempts, cancel unpaid checkouts or issue a refund."
        actions={
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            aria-label="Refresh orders"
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
          label="Filter orders by status"
        />
      </div>

      <div className="mb-5 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_160px_150px_150px]">
        <label className="relative block sm:col-span-2 xl:col-span-1">
          <span className="sr-only">Search orders</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search order #, buyer, seller or item…"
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
          value={paymentStatus}
          onChange={(event) => {
            setPaymentStatus(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by payment status"
          className="h-11 text-[13px]"
        >
          {PAYMENT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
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
        <div className="space-y-3" role="status" aria-label="Loading orders">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-36 rounded-2xl" />
          ))}
        </div>
      ) : error && !pagination ? (
        <ErrorState title="We couldn't load orders" message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Package className="h-7 w-7" />}
          title={hasFilters ? "No orders match these filters" : "No orders yet"}
          description={
            hasFilters
              ? "Try a different status, payment state or date range — or clear the filters to see every order."
              : "When buyers check out, their orders will show up here with payment and fulfilment details."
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
            {items.map((order) => (
              <OrderRow key={order.id} order={order} />
            ))}
          </div>
          {pagination ? (
            <Pagination pagination={pagination} onPageChange={setPage} label="orders" className="mt-5" />
          ) : null}
        </>
      )}
    </div>
  );
}

function OrderRow({ order }: { order: Order }) {
  const buyerName = order.buyer?.name ?? order.buyerSnapshot.name;
  const buyerEmail = order.buyer?.email ?? order.buyerSnapshot.email;
  const sellerName =
    order.seller?.businessName || order.seller?.name || order.sellerSnapshot.businessName || order.sellerSnapshot.name;
  const needsAttention = order.status === "pending" && order.paymentStatus === "unpaid" && !order.isReservationActive;

  return (
    <article className={cn("card overflow-hidden", needsAttention && "border-marigold/50")}>
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
        <Link
          href={`/dashboard/admin/orders/${order.id}`}
          className="block h-36 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-sand sm:h-24 sm:w-28"
        >
          {order.listingSnapshot.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={order.listingSnapshot.image}
              alt={order.listingSnapshot.title}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : null}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted">
            <span className="font-bold uppercase tracking-[0.14em]">#{order.id.slice(-6).toUpperCase()}</span>
            <span>· {formatDate(order.createdAt, "datetime")}</span>
            <span>· {timeAgo(order.createdAt)}</span>
          </div>
          <Link
            href={`/dashboard/admin/orders/${order.id}`}
            className="mt-1 block font-display text-xl font-medium leading-snug text-ink transition hover:text-forest-700"
          >
            {order.listingSnapshot.title}
          </Link>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
            <span className="font-semibold text-ink/80">{buyerName}</span>
            {buyerEmail ? ` (${buyerEmail})` : ""} → <span className="font-semibold text-ink/80">{sellerName}</span>
          </p>
          <p className="mt-0.5 text-[12px] text-muted">
            {order.shippingAddress?.city ? `Deliver to ${order.shippingAddress.city}` : "No delivery address yet"}
            {order.payment ? ` · ${order.payment.method} payment` : ""}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {order.status === "pending" && order.paymentStatus === "unpaid" && !order.isReservationActive ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-marigold-100 px-2.5 py-1 text-[11px] font-bold text-[#7a5205]">
                Checkout abandoned — can be cancelled
              </span>
            ) : (
              <OrderStatusBadge status={order.status} />
            )}
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-stretch justify-between gap-2 border-t border-line/70 pt-3 sm:w-[150px] sm:items-end sm:border-0 sm:pt-0">
          <div className="flex items-baseline justify-between gap-2 sm:flex-col sm:items-end sm:gap-0">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">Order total</span>
            <span className="font-display text-2xl font-semibold tabular-nums text-ink">{formatTaka(order.amount)}</span>
          </div>
          <Link
            href={`/dashboard/admin/orders/${order.id}`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-forest/25 bg-paper px-4 text-[12.5px] font-bold text-forest transition hover:bg-forest-50"
          >
            Manage order <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
