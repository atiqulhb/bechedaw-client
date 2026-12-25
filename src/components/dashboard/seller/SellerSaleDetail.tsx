"use client";

import {
  ArrowLeft,
  CircleCheck,
  Clock,
  CreditCard,
  Mail,
  MapPin,
  Package,
  PackageCheck,
  Phone,
  RefreshCw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "@/components/providers";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ErrorState, Notice } from "@/components/ui/Feedback";
import { ConfirmDialog } from "@/components/ui/Modal";
import { ApiError, api, getErrorMessage } from "@/lib/api";
import { cn, CONDITION_LABELS, formatDate, formatTaka, timeAgo } from "@/lib/format";
import type { Order } from "@/lib/types";

type SaleAction = "ship" | "deliver";

export function SellerSaleDetail() {
  const params = useParams<{ id: string }>();
  const orderId = params?.id ?? "";
  const toast = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [action, setAction] = useState<SaleAction | null>(null);
  const [acting, setActing] = useState(false);

  const load = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const response = await api.get<Order>(`/seller/sales/${orderId}`);
      setOrder(response.data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setNotFound(true);
      else setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const handleConfirm = async () => {
    if (!order || !action || acting) return;
    setActing(true);
    try {
      const response = await api.patch<Order>(`/seller/sales/${order.id}/${action}`);
      setOrder(response.data);
      toast.success(
        response.message ??
          (action === "ship" ? "Order marked as shipped. The buyer has been notified." : "Order marked as delivered."),
      );
      setAction(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setAction(null);
      setReloadKey((key) => key + 1);
    } finally {
      setActing(false);
    }
  };

  const timeline = useMemo(() => {
    if (!order) return [];
    return [
      { key: "placed", title: "Order placed", at: order.createdAt, done: true, icon: Package },
      {
        key: "paid",
        title: "Payment confirmed",
        at: order.paidAt,
        done: Boolean(order.paidAt) && (order.paymentStatus === "paid" || order.paymentStatus === "refunded"),
        icon: CreditCard,
      },
      { key: "shipped", title: "Shipped / handed over", at: order.shippedAt, done: Boolean(order.shippedAt), icon: Truck },
      { key: "delivered", title: "Delivered", at: order.deliveredAt, done: Boolean(order.deliveredAt), icon: PackageCheck },
    ];
  }, [order]);

  if (loading && !order) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading sale">
        <div className="skeleton h-8 w-48" />
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-5">
            <div className="skeleton h-52 rounded-2xl" />
            <div className="skeleton h-64 rounded-2xl" />
          </div>
          <div className="skeleton h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div>
        <ErrorState
          title="Sale not found"
          message="We couldn't find this order among your sales. It may belong to another seller or the link could be mistyped."
        />
        <div className="mt-5 flex justify-center">
          <ButtonLink href="/dashboard/seller/sales">Back to sales</ButtonLink>
        </div>
      </div>
    );
  }

  if (error && !order) {
    return (
      <ErrorState
        title="We couldn't load this sale"
        message={error}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  if (!order) return null;

  const toShip = order.status === "confirmed" && order.paymentStatus === "paid";
  const shipped = order.status === "shipped";
  const delivered = order.status === "delivered";
  const buyerName = order.buyer?.name ?? order.buyerSnapshot.name;
  const buyerEmail = order.buyer?.email ?? order.buyerSnapshot.email;
  const delivery = order.shippingAddress;
  const refunded = order.paymentStatus === "refunded" || order.status === "refunded";

  const confirmCopy =
    action === "ship"
      ? {
          title: "Mark this order as shipped?",
          description:
            "The buyer will be notified that their item is on the way. Only mark as shipped once you've dispatched or handed over the item.",
          confirmLabel: "Yes, mark as shipped",
        }
      : {
          title: "Mark this order as delivered?",
          description:
            "Confirm the buyer has received the item. The order becomes complete and the buyer can leave a review.",
          confirmLabel: "Yes, mark as delivered",
        };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/seller/sales"
          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-forest underline-offset-2 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to sales
        </Link>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-paper px-3.5 py-1.5 text-[12.5px] font-bold text-forest transition hover:bg-forest-50"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} /> Refresh
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">Sale #{order.id.slice(-6).toUpperCase()}</p>
          <h2 className="mt-1 font-display text-[28px] font-medium leading-tight tracking-tight text-ink sm:text-[32px]">
            {order.listingSnapshot.title}
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            Ordered {formatDate(order.createdAt, "datetime")} · Buyer {buyerName}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </div>

      {toShip ? (
        <Notice tone="warning" title="Ready to ship — payment is confirmed">
          The buyer has paid and is waiting for dispatch. Pack the item securely and send it to the delivery address
          below, then mark the order as shipped.
        </Notice>
      ) : null}
      {shipped ? (
        <Notice tone="info" title="In transit">
          Marked shipped on {formatDate(order.shippedAt, "datetime")}. Once the buyer receives it (or you drop it off),
          mark the order as delivered.
        </Notice>
      ) : null}
      {delivered ? (
        <Notice tone="success" title="Order completed">
          Delivered on {formatDate(order.deliveredAt, "datetime")}. The buyer can now review the purchase.
        </Notice>
      ) : null}
      {order.status === "pending" && order.paymentStatus === "unpaid" ? (
        <Notice tone="info" title="Waiting for the buyer to pay">
          The buyer has reserved your item but hasn&apos;t completed payment yet. Don&apos;t ship anything until the
          order is paid and confirmed — you&apos;ll get a notification the moment payment clears.
        </Notice>
      ) : null}
      {order.status === "cancelled" ? (
        <Notice tone="info" title="Order cancelled">
          The buyer didn&apos;t complete payment in time (or cancelled), and the item was released back to your listing.
        </Notice>
      ) : null}
      {refunded && order.status !== "cancelled" ? (
        <Notice tone="warning" title="Order refunded">
          This order was refunded to the buyer. Don&apos;t ship the item unless an admin asks you to.
        </Notice>
      ) : null}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <div className="min-w-0 space-y-5">
          {/* Item */}
          <section className="card p-5 sm:p-6">
            <h3 className="font-display text-xl font-medium text-ink">Item sold</h3>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row">
              <Link
                href={`/listings/${order.listingId}`}
                className="block h-44 w-full shrink-0 overflow-hidden rounded-2xl border border-line bg-sand sm:h-28 sm:w-36"
              >
                {order.listingSnapshot.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={order.listingSnapshot.image}
                    alt={order.listingSnapshot.title}
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </Link>
              <div className="min-w-0 flex-1">
                <p className="font-display text-xl font-medium leading-snug text-ink">
                  {order.listingSnapshot.title}
                </p>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {order.listingSnapshot.location}
                  </span>
                  <span>·</span>
                  <span>{CONDITION_LABELS[order.listingSnapshot.condition]}</span>
                </p>
                <p className="mt-3 font-display text-2xl font-semibold tabular-nums text-ink">
                  {formatTaka(order.amount)}
                </p>
                <p className="text-[12px] text-muted">Item price paid by the buyer</p>
              </div>
            </div>
          </section>

          {/* Buyer & delivery */}
          <section className="card p-5 sm:p-6">
            <h3 className="flex items-center gap-2 font-display text-xl font-medium text-ink">
              <Truck className="h-5 w-5 text-forest-600" /> Ship to
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-ivory/60 p-4 sm:col-span-2">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">Recipient</p>
                <p className="mt-1 font-display text-xl font-medium text-ink">{delivery.fullName || buyerName}</p>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px]">
                  <a
                    href={`tel:${delivery.phone || ""}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-ink/80 hover:text-forest"
                  >
                    <Phone className="h-3.5 w-3.5 text-forest-600" /> {delivery.phone || "No phone provided"}
                  </a>
                  <a
                    href={`mailto:${buyerEmail}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-ink/80 hover:text-forest"
                  >
                    <Mail className="h-3.5 w-3.5 text-forest-600" /> {buyerEmail}
                  </a>
                </div>
              </div>
              <div className="rounded-2xl border border-line bg-ivory/60 p-4 sm:col-span-2">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">Delivery address</p>
                <p className="mt-1 whitespace-pre-line text-[14px] font-semibold leading-relaxed text-ink">
                  {delivery.address || "—"}
                </p>
                <p className="mt-1 text-[13px] text-muted">{delivery.city}</p>
                {delivery.note ? (
                  <p className="mt-2 rounded-xl border border-dashed border-marigold/40 bg-marigold-100/50 px-3 py-2 text-[12.5px] leading-relaxed text-[#6f4a04]">
                    <strong className="font-bold">Buyer&apos;s note:</strong> {delivery.note}
                  </p>
                ) : null}
              </div>
            </div>
            <p className="mt-3 flex items-start gap-1.5 text-[12px] leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-600" />
              These details come from the buyer&apos;s checkout and are only shared with you for fulfilment.
            </p>
          </section>

          {/* Timeline */}
          {order.status !== "cancelled" && !refunded ? (
            <section className="card p-5 sm:p-6">
              <h3 className="font-display text-xl font-medium text-ink">Order progress</h3>
              <ol className="mt-4 space-y-0">
                {timeline.map((step, index) => {
                  const isLast = index === timeline.length - 1;
                  return (
                    <li key={step.key} className="relative flex gap-3.5 pb-5 last:pb-0">
                      {!isLast ? (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute left-[17px] top-9 h-[calc(100%-28px)] w-0.5 rounded-full",
                            timeline[index + 1].done ? "bg-forest" : "bg-sand-dark",
                          )}
                        />
                      ) : null}
                      <span
                        className={cn(
                          "relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2",
                          step.done ? "border-forest bg-forest text-ivory" : "border-dashed border-line bg-ivory text-muted",
                        )}
                      >
                        {step.done ? <CircleCheck className="h-4 w-4" /> : <step.icon className="h-4 w-4" />}
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className={cn("text-sm font-bold", step.done ? "text-ink" : "text-muted")}>{step.title}</p>
                        <p className="mt-0.5 text-[12.5px] text-muted">
                          {step.at && step.done ? `${formatDate(step.at, "datetime")} · ${timeAgo(step.at)}` : "Pending"}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          ) : null}
        </div>

        {/* Aside */}
        <aside className="space-y-4 lg:sticky lg:top-[124px]">
          <section className="card overflow-hidden">
            <div className="border-b border-line bg-ivory/70 px-5 py-3.5">
              <h3 className="font-display text-xl font-medium text-ink">Payout summary</h3>
            </div>
            <div className="space-y-4 p-5">
              <dl className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Item price</dt>
                  <dd className="font-semibold tabular-nums text-ink">{formatTaka(order.amount)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Payment status</dt>
                  <dd>
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t border-dashed border-line pt-3">
                  <dt className="font-display text-lg font-medium text-ink">Order total</dt>
                  <dd className="font-display text-2xl font-semibold tabular-nums text-ink">
                    {formatTaka(order.amount)}
                  </dd>
                </div>
              </dl>

              {toShip ? (
                <div className="space-y-2">
                  <Button size="lg" className="w-full" onClick={() => setAction("ship")} disabled={acting}>
                    <Truck className="h-[18px] w-[18px]" /> Mark as shipped
                  </Button>
                  <p className="text-center text-[11.5px] leading-relaxed text-muted">
                    The buyer gets a notification and sees the new status immediately.
                  </p>
                </div>
              ) : null}

              {shipped ? (
                <div className="space-y-2">
                  <Button size="lg" className="w-full" onClick={() => setAction("deliver")} disabled={acting}>
                    <PackageCheck className="h-[18px] w-[18px]" /> Mark as delivered
                  </Button>
                  <p className="text-center text-[11.5px] leading-relaxed text-muted">
                    The buyer can also confirm delivery themselves from their order page.
                  </p>
                </div>
              ) : null}

              {delivered ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 rounded-2xl border border-forest/20 bg-forest-50/70 px-4 py-3 text-[12.5px] font-semibold text-forest-700">
                    <CircleCheck className="h-4 w-4 shrink-0" /> This sale is complete. Nice work!
                  </div>
                  <ButtonLink href="/dashboard/seller/listings/create" variant="outline" className="w-full">
                    List something new
                  </ButtonLink>
                </div>
              ) : null}

              {order.status === "pending" && order.paymentStatus === "unpaid" ? (
                <div className="flex items-start gap-2 rounded-2xl border border-dashed border-line bg-ivory/70 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-marigold-600" />
                  <span>
                    Waiting on payment
                    {order.reservedUntil ? ` — the buyer's reservation ends ${formatDate(order.reservedUntil, "datetime")}` : ""}
                    . The order updates automatically once Stripe confirms the payment.
                  </span>
                </div>
              ) : null}

              {order.status === "cancelled" || refunded ? (
                <div className="flex items-start gap-2 rounded-2xl border border-dashed border-line bg-ivory/70 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
                  <Package className="mt-0.5 h-4 w-4 shrink-0" />
                  No action is needed from you for this order.
                </div>
              ) : null}
            </div>
          </section>

          <section className="card p-5">
            <h3 className="font-display text-lg font-medium text-ink">Questions about this sale?</h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
              If something looks wrong — payment, delivery address or a refund request — contact the Bechedaw support
              team and include the order number.
            </p>
            <Link
              href={`/contact?subject=${encodeURIComponent(`Seller help — order #${order.id.slice(-6).toUpperCase()}`)}`}
              className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-bold text-forest underline-offset-2 hover:underline"
            >
              Contact support
            </Link>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(action)}
        title={confirmCopy.title}
        description={confirmCopy.description}
        confirmLabel={acting ? "Updating…" : confirmCopy.confirmLabel}
        cancelLabel="Not yet"
        loading={acting}
        onConfirm={handleConfirm}
        onClose={() => {
          if (!acting) setAction(null);
        }}
      >
        <div className="rounded-2xl border border-line bg-ivory/60 p-3.5 text-[13px] leading-relaxed text-ink/80">
          <p className="font-bold text-ink">{order.listingSnapshot.title}</p>
          <p className="mt-0.5 text-muted">
            {formatTaka(order.amount)} · {buyerName} · {delivery.city}
          </p>
        </div>
      </ConfirmDialog>
    </div>
  );
}
