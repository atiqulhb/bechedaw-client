"use client";

import { CircleCheck, Clock, Package, ReceiptText, ShieldCheck, ShoppingBag, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { useAppSession } from "@/components/providers";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Feedback";
import { ApiError, api, getErrorMessage, getErrorFields } from "@/lib/api";
import { formatDate, formatTaka } from "@/lib/format";
import type { Order } from "@/lib/types";

type ResultState = "verifying" | "success" | "pending" | "failed";

function sleep(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

function isPaidOrder(order: Order | null | undefined): boolean {
  return Boolean(order && order.paymentStatus === "paid" && order.status !== "pending");
}

function ResultInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { refresh: refreshSession } = useAppSession();

  const orderId = searchParams.get("orderId") ?? "";
  const sessionId = searchParams.get("session_id") ?? "";

  const [state, setState] = useState<ResultState>("verifying");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const startedRef = useRef(false);

  const verify = useCallback(async () => {
    setState("verifying");
    setError(null);

    // Case 1: Stripe redirected back with a session id — verify it server-side.
    if (sessionId) {
      let lastOrder: Order | null = null;
      for (let attempt = 0; attempt < 6; attempt += 1) {
        setAttempts(attempt + 1);
        try {
          const response = await api.post<Order | null>("/payments/verify", { sessionId });
          lastOrder = response.data;
          if (lastOrder) setOrder(lastOrder);
          if (isPaidOrder(lastOrder)) {
            setState("success");
            void refreshSession();
            return;
          }
          // 202 / still settling server-side: wait briefly and ask again.
          await sleep(1800);
        } catch (err) {
          if (err instanceof ApiError && err.status === 404) {
            setError("We couldn't find a payment session for this account.");
            setState("failed");
            return;
          }
          if (err instanceof ApiError && err.status === 409) {
            setError(err.message);
            setState("failed");
            return;
          }
          setError(getErrorMessage(err));
          setState("failed");
          return;
        }
      }

      if (lastOrder) {
        setOrder(lastOrder);
        if (lastOrder.paymentStatus === "unpaid") {
          setError(
            "Stripe hasn't confirmed the payment yet. If you completed payment, wait a moment and check the order — otherwise you can try paying again from checkout.",
          );
          setState("pending");
          return;
        }
      }
      setError("We couldn't confirm your payment yet. Please check your order in a moment.");
      setState("pending");
      return;
    }

    // Case 2: no session id — fall back to the order's own status.
    if (!orderId) {
      setError("This page needs an order or payment reference. Open your orders dashboard to see your purchases.");
      setState("failed");
      return;
    }

    try {
      const response = await api.get<Order>(`/orders/${orderId}`);
      const data = response.data;
      setOrder(data);
      if (isPaidOrder(data)) {
        setState("success");
      } else if (data.status === "pending" && data.paymentStatus === "unpaid") {
        setState("pending");
      } else if (data.status === "cancelled") {
        setError("This checkout was cancelled before payment. The item was released.");
        setState("failed");
      } else if (data.paymentStatus === "refunded") {
        setError("This order was refunded. The payment is no longer active.");
        setState("failed");
      } else {
        setState("pending");
      }
    } catch (err) {
      setError(getErrorMessage(err));
      setState("failed");
    }
  }, [orderId, sessionId, refreshSession]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void verify();
  }, [verify]);

  const retry = () => {
    startedRef.current = true;
    void verify();
  };

  const continueToOrder = () => {
    if (order?.id) router.push(`/dashboard/user/orders/${order.id}`);
    else if (orderId) router.push(`/dashboard/user/orders/${orderId}`);
    else router.push("/dashboard/user/orders");
  };

  return (
    <div className="container-page py-10 lg:py-14">
      <div className="mx-auto max-w-3xl">
        {state === "verifying" ? (
          <div className="card p-7 text-center sm:p-10">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-50 text-forest-700">
              <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-forest-600 border-t-transparent" />
            </div>
            <p className="eyebrow">Confirming with Stripe</p>
            <h1 className="mt-2 font-display text-4xl font-medium tracking-tight text-ink">Verifying your payment…</h1>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-muted">
              Please keep this page open for a few seconds. We&apos;re checking the payment directly with Stripe and
              updating your order — never close the page and pay again.
            </p>
            {attempts > 1 ? (
              <p className="mt-3 text-[12.5px] text-muted">
                Still confirming (attempt {attempts} of 6). Larger payments can take a few extra seconds.
              </p>
            ) : null}
            <div className="mx-auto mt-6 flex max-w-md items-center justify-center gap-2 rounded-2xl border border-dashed border-forest/25 bg-forest-50/60 px-4 py-3 text-[12.5px] font-semibold text-forest-700">
              <ShieldCheck className="h-4 w-4" /> Server-side verification · safe to wait
            </div>
          </div>
        ) : null}

        {state === "success" && order ? (
          <div className="card overflow-hidden">
            <div className="relative overflow-hidden bg-forest px-6 py-9 text-center text-ivory sm:px-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.08]"
                style={{ backgroundImage: "radial-gradient(#f7f1e5 1px, transparent 1px)", backgroundSize: "20px 20px" }}
              />
              <div className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-marigold text-ink shadow-lift">
                <CircleCheck className="h-9 w-9" strokeWidth={2.2} />
              </div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-marigold">Payment confirmed</p>
              <h1 className="mt-2 font-display text-4xl font-medium tracking-tight sm:text-5xl">
                It&apos;s officially yours!
              </h1>
              <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-ivory/75">
                Your payment for <strong className="font-semibold text-ivory">{order.listingSnapshot.title}</strong> was
                verified. The seller has been notified and will ship or arrange handover using your delivery details.
              </p>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-col gap-4 rounded-2xl border border-line bg-ivory/60 p-4 sm:flex-row sm:items-center">
                <span className="block h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-sand">
                  {order.listingSnapshot.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={order.listingSnapshot.image}
                      alt={order.listingSnapshot.title}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Order #{order.id.slice(-6).toUpperCase()}</p>
                  <p className="mt-1 font-display text-xl font-medium leading-snug text-ink">
                    {order.listingSnapshot.title}
                  </p>
                  <p className="mt-1 text-[13px] text-muted">
                    Sold by {order.sellerSnapshot.businessName || order.sellerSnapshot.name}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Total paid</p>
                  <p className="mt-1 font-display text-3xl font-semibold text-ink">{formatTaka(order.amount)}</p>
                  {order.paidAt ? (
                    <p className="mt-1 text-[12px] text-muted">Paid {formatDate(order.paidAt, "datetime")}</p>
                  ) : null}
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {[
                  {
                    icon: Package,
                    title: "Seller prepares",
                    text: "They can see your delivery address and will mark the order shipped.",
                  },
                  {
                    icon: ShoppingBag,
                    title: "Confirm delivery",
                    text: "Once it arrives, confirm delivery from your order page to unlock reviews.",
                  },
                  {
                    icon: ReceiptText,
                    title: "Leave a review",
                    text: "After delivery, rate your experience to help the next buyer.",
                  },
                ].map((step, index) => (
                  <div key={step.title} className="rounded-2xl border border-line bg-paper p-4">
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-forest-50 text-forest-700">
                        <step.icon className="h-[18px] w-[18px]" />
                      </span>
                      <span className="font-display text-xl font-light italic text-marigold-600">0{index + 1}</span>
                    </div>
                    <p className="mt-2.5 text-sm font-bold text-ink">{step.title}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{step.text}</p>
                  </div>
                ))}
              </div>

              {order.payment ? (
                <p className="mt-4 rounded-xl border border-line bg-ivory/60 px-4 py-2.5 text-[12px] text-muted">
                  Transaction ID:{" "}
                  <span className="font-mono font-semibold text-ink">{order.payment.transactionId}</span> · method:{" "}
                  <span className="font-semibold text-ink">{order.payment.method}</span>
                </p>
              ) : null}

              <div className="mt-6 flex flex-wrap gap-2.5">
                <Button size="lg" onClick={continueToOrder}>
                  View order details
                </Button>
                <ButtonLink href="/listings" variant="outline" size="lg">
                  Keep browsing
                </ButtonLink>
                <ButtonLink href="/dashboard/user/orders" variant="ghost" size="lg">
                  All my orders
                </ButtonLink>
              </div>
            </div>
          </div>
        ) : null}

        {state === "pending" && order ? (
          <div className="card overflow-hidden">
            <div className="border-b border-line bg-marigold-100 px-6 py-7 text-center sm:px-10">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-paper text-[#7a5205] shadow-paper">
                <Clock className="h-7 w-7" />
              </div>
              <p className="eyebrow">Awaiting confirmation</p>
              <h1 className="mt-2 font-display text-4xl font-medium tracking-tight text-ink">
                {order.paymentStatus === "unpaid" ? "Payment not completed yet" : "Payment is still settling"}
              </h1>
              <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-ink/70">
                {error ??
                  "Stripe hasn't sent us a confirmed payment for this order yet. If you just paid, wait a few seconds and check again."}
              </p>
            </div>
            <div className="p-6 sm:p-8">
              <OrderMini order={order} />
              <Notice tone="info" className="mt-5" title="What you can do now">
                {order.status === "pending" && order.paymentStatus === "unpaid"
                  ? "If you didn't finish paying, return to checkout before the reservation expires. If you did pay, do not pay again — check the status below."
                  : "Your payment is being confirmed. Do not pay again — refresh the status in a moment."}
              </Notice>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Button size="lg" onClick={retry}>
                  Check payment status again
                </Button>
                {order.status === "pending" && order.paymentStatus === "unpaid" ? (
                  <ButtonLink href={`/checkout/${order.id}`} variant="outline" size="lg">
                    Return to checkout
                  </ButtonLink>
                ) : null}
                <ButtonLink href={`/dashboard/user/orders/${order.id}`} variant="ghost" size="lg">
                  View order
                </ButtonLink>
              </div>
            </div>
          </div>
        ) : null}

        {state === "failed" ? (
          <div className="card overflow-hidden">
            <div className="border-b border-line bg-chili-100/70 px-6 py-8 text-center sm:px-10">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-paper text-chili shadow-paper">
                <TriangleAlert className="h-7 w-7" />
              </div>
              <p className="eyebrow">Payment not confirmed</p>
              <h1 className="mt-2 font-display text-4xl font-medium tracking-tight text-ink">
                We couldn&apos;t confirm this payment
              </h1>
              <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-ink/70">
                {error ?? "The payment was not completed or was cancelled."}
              </p>
            </div>
            <div className="p-6 sm:p-8">
              {order ? <OrderMini order={order} /> : null}
              <Notice tone="warning" className="mt-5" title="If money left your account">
                Don&apos;t worry — failed or late payments are automatically refunded by Bechedaw. If you see a charge
                for an order that isn&apos;t marked paid, contact support with your order reference.
              </Notice>
              <div className="mt-6 flex flex-wrap gap-2.5">
                {order?.id ? (
                  <ButtonLink href={`/dashboard/user/orders/${order.id}`} size="lg">
                    View the order
                  </ButtonLink>
                ) : null}
                <ButtonLink href="/dashboard/user/orders" variant="outline" size="lg">
                  Go to my orders
                </ButtonLink>
                <ButtonLink href="/listings" variant="ghost" size="lg">
                  Keep browsing
                </ButtonLink>
                <ButtonLink href="/contact" variant="ghost" size="lg">
                  Contact support
                </ButtonLink>
              </div>
              <p className="mt-4 text-[12.5px] text-muted">
                If you were trying to buy and the item is still available, you can start a new order from the listing
                page.
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function OrderMini({ order }: { order: Order }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-ivory/60 p-4 sm:flex-row sm:items-center">
      <span className="block h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-sand">
        {order.listingSnapshot.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={order.listingSnapshot.image} alt="" className="h-full w-full object-cover" />
        ) : null}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
          Order #{order.id.slice(-6).toUpperCase()}
        </p>
        <p className="mt-0.5 truncate font-display text-lg font-medium text-ink">{order.listingSnapshot.title}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </div>
      <div className="sm:text-right">
        <p className="font-display text-2xl font-semibold text-ink">{formatTaka(order.amount)}</p>
        <Link
          href={order.listingId ? `/listings/${order.listingId}` : "/listings"}
          className="text-[12px] font-semibold text-forest underline-offset-2 hover:underline"
        >
          View listing
        </Link>
      </div>
    </div>
  );
}

export function CheckoutResultClient() {
  return (
    <RoleGuard allow={["user", "seller"]}>
      <ResultInner />
    </RoleGuard>
  );
}
