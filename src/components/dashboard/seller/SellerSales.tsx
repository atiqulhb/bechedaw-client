"use client";

import {
  ArrowRight,
  CircleCheck,
  Clock,
  Package,
  RefreshCw,
  Search,
  Truck,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Tabs } from "@/components/dashboard/Tabs";
import { PageHeading } from "@/components/dashboard/ui";
import { useToast } from "@/components/providers";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { Input } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Modal";
import { api, getErrorMessage } from "@/lib/api";
import { formatDate, formatTaka, timeAgo } from "@/lib/format";
import type { Order } from "@/lib/types";

type SaleTab = "all" | "to_ship" | "shipped" | "delivered" | "other";
type SaleAction = "ship" | "deliver";

function bucketFor(order: Order): Exclude<SaleTab, "all"> {
  if (order.status === "confirmed" && order.paymentStatus === "paid") return "to_ship";
  if (order.status === "shipped") return "shipped";
  if (order.status === "delivered") return "delivered";
  return "other";
}

function actionCopy(action: SaleAction): { title: string; description: string; confirmLabel: string; done: string } {
  if (action === "ship") {
    return {
      title: "Mark this order as shipped?",
      description:
        "The buyer will be notified that their item is on the way. Only mark as shipped once you've dispatched or handed over the item.",
      confirmLabel: "Yes, mark as shipped",
      done: "Order marked as shipped. The buyer has been notified.",
    };
  }
  return {
    title: "Mark this order as delivered?",
    description:
      "Confirm the buyer has received the item. The order becomes complete and the buyer can leave a review.",
    confirmLabel: "Yes, mark as delivered",
    done: "Order marked as delivered.",
  };
}

export function SellerSales() {
  const toast = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [tab, setTab] = useState<SaleTab>("all");
  const [query, setQuery] = useState("");
  const [action, setAction] = useState<{ type: SaleAction; order: Order } | null>(null);
  const [acting, setActing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<Order[]>("/seller/sales");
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
    const result: Record<SaleTab, number> = { all: orders.length, to_ship: 0, shipped: 0, delivered: 0, other: 0 };
    for (const order of orders) result[bucketFor(order)] += 1;
    return result;
  }, [orders]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (tab !== "all" && bucketFor(order) !== tab) return false;
      if (!needle) return true;
      return (
        order.listingSnapshot.title.toLowerCase().includes(needle) ||
        (order.buyer?.name ?? order.buyerSnapshot.name).toLowerCase().includes(needle) ||
        order.id.toLowerCase().includes(needle)
      );
    });
  }, [orders, tab, query]);

  const tabs: Array<{ value: SaleTab; label: string; count: number }> = [
    { value: "all", label: "All sales", count: counts.all },
    { value: "to_ship", label: "To ship", count: counts.to_ship },
    { value: "shipped", label: "In transit", count: counts.shipped },
    { value: "delivered", label: "Delivered", count: counts.delivered },
    { value: "other", label: "Unpaid / closed", count: counts.other },
  ];

  const handleAction = async () => {
    if (!action || acting) return;
    const { type, order } = action;
    setActing(true);
    try {
      const response = await api.patch<Order>(`/seller/sales/${order.id}/${type}`);
      setOrders((current) => current.map((item) => (item.id === order.id ? { ...item, ...response.data } : item)));
      toast.success(response.message ?? actionCopy(type).done);
      setAction(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setAction(null);
      setReloadKey((key) => key + 1);
    } finally {
      setActing(false);
    }
  };

  const copy = action ? actionCopy(action.type) : null;

  return (
    <div>
      <PageHeading
        title="Sales"
        description="Orders buyers have placed on your listings. Ship promptly after payment and keep statuses up to date."
        actions={
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            aria-label="Refresh sales"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-paper text-forest transition hover:bg-forest-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading && orders.length > 0 ? "animate-spin" : ""}`} />
          </button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs tabs={tabs} value={tab} onChange={setTab} label="Filter sales by fulfilment stage" />
        <label className="relative block w-full sm:max-w-[240px]">
          <span className="sr-only">Search sales</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search item, buyer, order #…"
            className="h-10 pl-10 text-[13px]"
          />
        </label>
      </div>

      {loading && orders.length === 0 ? (
        <div className="space-y-3" role="status" aria-label="Loading sales">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="skeleton h-36 rounded-2xl" />
          ))}
        </div>
      ) : error && orders.length === 0 ? (
        <ErrorState
          title="We couldn't load your sales"
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-7 w-7" />}
          title="No sales yet"
          description="When a buyer pays for one of your listings, the order appears here with their delivery details so you can ship it."
          action={<ButtonLink href="/dashboard/seller/listings/create">Create a listing</ButtonLink>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-7 w-7" />}
          title="No sales in this view"
          description={
            query.trim()
              ? `Nothing matched “${query.trim()}”. Try a different search or clear the filters.`
              : "There are no sales at this stage right now."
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
            <SaleRow
              key={order.id}
              order={order}
              onAction={(type) => setAction({ type, order })}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(action)}
        title={copy?.title ?? ""}
        description={copy?.description ?? ""}
        confirmLabel={acting ? "Updating…" : copy?.confirmLabel}
        cancelLabel="Not yet"
        loading={acting}
        onConfirm={handleAction}
        onClose={() => {
          if (!acting) setAction(null);
        }}
      >
        {action ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-ivory/60 p-3">
              <span className="block h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-sand">
                {action.order.listingSnapshot.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={action.order.listingSnapshot.image} alt="" className="h-full w-full object-cover" />
                ) : null}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-medium text-ink">
                  {action.order.listingSnapshot.title}
                </p>
                <p className="text-[12.5px] text-muted">
                  {formatTaka(action.order.amount)} · for {action.order.buyer?.name ?? action.order.buyerSnapshot.name}
                </p>
              </div>
            </div>
            <div className="rounded-2xl border border-line bg-paper p-3 text-[12.5px] leading-relaxed text-muted">
              <p className="font-bold text-ink">Deliver to</p>
              <p className="mt-0.5">
                {action.order.shippingAddress.fullName} · {action.order.shippingAddress.phone}
              </p>
              <p>
                {action.order.shippingAddress.address}, {action.order.shippingAddress.city}
              </p>
              {action.order.shippingAddress.note ? <p>Note: {action.order.shippingAddress.note}</p> : null}
            </div>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

function SaleRow({ order, onAction }: { order: Order; onAction: (type: SaleAction) => void }) {
  const toShip = bucketFor(order) === "to_ship";
  const shipped = bucketFor(order) === "shipped";
  const buyerName = order.buyer?.name ?? order.buyerSnapshot.name;
  const city = order.shippingAddress?.city;

  return (
    <article className="card overflow-hidden">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
        <Link
          href={`/dashboard/seller/sales/${order.id}`}
          className="block h-40 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-sand sm:h-24 sm:w-28"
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
            <span>· {formatDate(order.createdAt)}</span>
            <span>· {timeAgo(order.createdAt)}</span>
          </div>
          <Link
            href={`/dashboard/seller/sales/${order.id}`}
            className="mt-1 block font-display text-xl font-medium leading-snug text-ink transition hover:text-forest-700"
          >
            {order.listingSnapshot.title}
          </Link>
          <p className="mt-1 text-[13px] text-muted">
            Buyer <span className="font-semibold text-ink/80">{buyerName}</span>
            {city ? ` · ${city}` : ""}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {order.status === "pending" && order.paymentStatus === "unpaid" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-[11px] font-bold text-ink/70">
                <Clock className="h-3 w-3" /> Awaiting payment
              </span>
            ) : (
              <OrderStatusBadge status={order.status} />
            )}
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>

          {toShip ? (
            <p className="mt-2.5 flex items-start gap-1.5 text-[12.5px] font-semibold leading-relaxed text-forest-700">
              <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Payment received — pack and ship this order, then mark it
              as shipped.
            </p>
          ) : null}
          {shipped ? (
            <p className="mt-2.5 flex items-start gap-1.5 text-[12.5px] font-semibold leading-relaxed text-sky">
              <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0" /> On the way. Mark delivered once the buyer receives it.
            </p>
          ) : null}
          {order.status === "delivered" ? (
            <p className="mt-2.5 flex items-start gap-1.5 text-[12.5px] font-semibold leading-relaxed text-forest-700">
              <CircleCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Completed
              {order.deliveredAt ? ` on ${formatDate(order.deliveredAt)}` : ""}.
              {order.canReview ? " The buyer can still leave a review." : ""}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-col items-stretch gap-2 border-t border-line/70 pt-3 sm:w-[170px] sm:items-end sm:border-0 sm:pt-0">
          <div className="flex items-baseline justify-between gap-2 sm:flex-col sm:items-end sm:gap-0">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">Order total</span>
            <span className="font-display text-2xl font-semibold tabular-nums text-ink">{formatTaka(order.amount)}</span>
          </div>
          {toShip ? (
            <Button size="sm" onClick={() => onAction("ship")} className="w-full sm:w-auto">
              <Truck className="h-3.5 w-3.5" /> Mark as shipped
            </Button>
          ) : shipped ? (
            <Button size="sm" onClick={() => onAction("deliver")} className="w-full sm:w-auto">
              <CircleCheck className="h-3.5 w-3.5" /> Mark as delivered
            </Button>
          ) : (
            <ButtonLink href={`/dashboard/seller/sales/${order.id}`} variant="outline" size="sm" className="w-full sm:w-auto">
              View details <ArrowRight className="h-3.5 w-3.5" />
            </ButtonLink>
          )}
          {toShip || shipped ? (
            <Link
              href={`/dashboard/seller/sales/${order.id}`}
              className="text-center text-[12px] font-bold text-forest underline-offset-2 hover:underline sm:text-right"
            >
              View delivery details
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}
