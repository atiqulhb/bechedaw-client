"use client";

import { ArrowRight, Clock, Package, RefreshCw, Search, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeading } from "@/components/dashboard/ui";
import { Tabs } from "@/components/dashboard/Tabs";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { Input } from "@/components/ui/Field";
import { api, getErrorMessage } from "@/lib/api";
import { cn, formatDate, formatTaka } from "@/lib/format";
import type { Order } from "@/lib/types";

type OrderTab = "all" | "active" | "delivered" | "closed";

const ACTIVE_STATUSES = new Set(["pending", "confirmed", "shipped"]);
const CLOSED_STATUSES = new Set(["cancelled", "refunded"]);

function tabFor(order: Order): Exclude<OrderTab, "all"> {
  if (ACTIVE_STATUSES.has(order.status)) return "active";
  if (order.status === "delivered") return "delivered";
  return "closed";
}

export function UserOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [tab, setTab] = useState<OrderTab>("all");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<Order[]>("/orders");
      setOrders(Array.isArray(response.data) ? response.data : []);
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
    const result = { all: orders.length, active: 0, delivered: 0, closed: 0 };
    for (const order of orders) result[tabFor(order)] += 1;
    return result;
  }, [orders]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (tab !== "all" && tabFor(order) !== tab) return false;
      if (!needle) return true;
      return (
        order.listingSnapshot.title.toLowerCase().includes(needle) ||
        order.id.toLowerCase().includes(needle) ||
        (order.sellerSnapshot.businessName || order.sellerSnapshot.name).toLowerCase().includes(needle)
      );
    });
  }, [orders, tab, query]);

  const tabs: Array<{ value: OrderTab; label: string; count: number }> = [
    { value: "all", label: "All orders", count: counts.all },
    { value: "active", label: "Active", count: counts.active },
    { value: "delivered", label: "Delivered", count: counts.delivered },
    { value: "closed", label: "Cancelled / refunded", count: counts.closed },
  ];

  return (
    <div>
      <PageHeading
        title="My orders"
        description="Every item you've reserved or bought — with live payment, shipping and delivery status."
        actions={
          <>
            <ButtonLink href="/listings" size="md">
              <ShoppingBag className="h-4 w-4" /> Browse listings
            </ButtonLink>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              aria-label="Refresh orders"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-paper text-forest transition hover:bg-forest-50"
            >
              <RefreshCw className={cn("h-4 w-4", loading && orders.length > 0 && "animate-spin")} />
            </button>
          </>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs tabs={tabs} value={tab} onChange={setTab} label="Filter orders by status" />
        <label className="relative block w-full sm:max-w-[240px]">
          <span className="sr-only">Search orders</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your orders…"
            className="h-10 pl-10 text-[13px]"
          />
        </label>
      </div>

      {loading && orders.length === 0 ? (
        <div className="space-y-3" role="status" aria-label="Loading orders">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="skeleton h-32 rounded-2xl" />
          ))}
        </div>
      ) : error && orders.length === 0 ? (
        <ErrorState
          title="We couldn't load your orders"
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="No orders yet"
          description="When you spot something you love, tap Buy Now to reserve it for 20 minutes and pay securely through Stripe. Your orders will appear here."
          action={<ButtonLink href="/listings">Start browsing</ButtonLink>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-7 w-7" />}
          title="No matching orders"
          description={
            query.trim()
              ? `Nothing matched “${query.trim()}”. Try a different item title or clear the search.`
              : "There are no orders in this tab yet."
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
          {filtered.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}

function OrderCard({ order }: { order: Order }) {
  const payNow = order.status === "pending" && order.paymentStatus === "unpaid";
  const confirmDelivery = order.status === "shipped";
  const reviewPrompt = order.status === "delivered" && order.canReview;

  let hint: string | null = null;
  if (payNow) {
    hint = order.isReservationActive
      ? "Your reservation is active — finish payment before the 20-minute hold ends."
      : "Payment was not completed and the reservation may have expired. Refresh to check the latest status.";
  } else if (order.status === "confirmed") {
    hint = "Payment confirmed. The seller is preparing your item for handover.";
  } else if (confirmDelivery) {
    hint = "The seller marked this shipped. Confirm delivery when it arrives.";
  } else if (reviewPrompt) {
    hint = "Delivered! Leave a review to help the next buyer.";
  } else if (order.status === "refunded") {
    hint = "This order was refunded. The payment has been returned.";
  }

  let action: { href: string; label: string; primary: boolean } = {
    href: `/dashboard/user/orders/${order.id}`,
    label: "View details",
    primary: payNow || confirmDelivery,
  };
  if (payNow) action = { href: `/checkout/${order.id}`, label: "Complete payment", primary: true };
  else if (confirmDelivery || reviewPrompt) {
    action = { href: `/dashboard/user/orders/${order.id}`, label: confirmDelivery ? "Confirm delivery" : "Leave a review", primary: true };
  }

  return (
    <article className="card overflow-hidden">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
        <Link
          href={`/listings/${order.listingId}`}
          className="block h-40 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-sand sm:h-24 sm:w-28"
        >
          {order.listingSnapshot.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={order.listingSnapshot.image}
              alt={order.listingSnapshot.title}
              className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
              loading="lazy"
            />
          ) : null}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
              #{order.id.slice(-6).toUpperCase()}
            </span>
            <span className="text-[12px] text-muted">· {formatDate(order.createdAt)}</span>
          </div>
          <Link
            href={`/dashboard/user/orders/${order.id}`}
            className="mt-1 block font-display text-xl font-medium leading-snug text-ink transition hover:text-forest-700"
          >
            {order.listingSnapshot.title}
          </Link>
          <p className="mt-1 text-[13px] text-muted">
            Sold by{" "}
            <span className="font-semibold text-ink/80">
              {order.sellerSnapshot.businessName || order.sellerSnapshot.name}
            </span>{" "}
            · {order.listingSnapshot.location}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>

          {hint ? (
            <p
              className={cn(
                "mt-3 flex items-start gap-1.5 text-[12.5px] leading-relaxed",
                payNow || confirmDelivery || reviewPrompt ? "font-semibold text-forest-700" : "text-muted",
              )}
            >
              {payNow ? (
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              ) : (
                <Package className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              )}
              {hint}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-row items-center justify-between gap-3 border-t border-line/70 pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
          <div className="sm:text-right">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">Total</p>
            <p className="font-display text-2xl font-semibold tabular-nums text-ink">{formatTaka(order.amount)}</p>
          </div>
          <ButtonLink href={action.href} size="sm" variant={action.primary ? "primary" : "outline"}>
            {action.label} <ArrowRight className="h-3.5 w-3.5" />
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
