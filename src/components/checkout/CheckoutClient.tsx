"use client";

import {
  ArrowLeft,
  CircleCheck,
  Clock,
  CreditCard,
  LockKeyhole,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  TriangleAlert,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { useAppSession, useToast, useWishlist } from "@/components/providers";
import { Badge, OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { ErrorState, Notice } from "@/components/ui/Feedback";
import { ApiError, api, getErrorMessage, getErrorFields } from "@/lib/api";
import { cn, formatTaka } from "@/lib/format";
import type { Order } from "@/lib/types";

interface ShippingForm {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  note: string;
}

type ShippingErrors = Partial<Record<keyof ShippingForm | "form", string>>;

const EMPTY_SHIPPING: ShippingForm = { fullName: "", phone: "", address: "", city: "", note: "" };
const RESERVATION_MINUTES = 20;

function formFromOrder(order: Order): ShippingForm {
  const address = order.shippingAddress ?? EMPTY_SHIPPING;
  return {
    fullName: address.fullName ?? "",
    phone: address.phone ?? "",
    address: address.address ?? "",
    city: address.city ?? "",
    note: address.note ?? "",
  };
}

function validateShipping(values: ShippingForm): ShippingErrors {
  const errors: ShippingErrors = {};
  if (values.fullName.trim().length < 2) errors.fullName = "Enter the recipient's full name.";
  const phone = values.phone.trim();
  if (!phone) errors.phone = "Enter a phone number for delivery updates.";
  else if (phone.length < 7 || phone.length > 20 || !/^[0-9+\-\s()]+$/.test(phone))
    errors.phone = "Enter a valid phone number (digits, spaces, +, - and parentheses only).";
  if (values.address.trim().length < 10) errors.address = "Enter a complete address (at least 10 characters).";
  if (values.city.trim().length < 2) errors.city = "Enter your city or town.";
  if (values.note.trim().length > 300) errors.note = "Keep the delivery note under 300 characters.";
  return errors;
}

function sameShipping(a: ShippingForm, b: ShippingForm): boolean {
  return (
    a.fullName.trim() === b.fullName.trim() &&
    a.phone.trim() === b.phone.trim() &&
    a.address.trim() === b.address.trim() &&
    a.city.trim() === b.city.trim() &&
    a.note.trim() === b.note.trim()
  );
}

function useCountdown(target: string | null | undefined) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!target) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [target]);

  if (!target) return { msLeft: 0, expired: true, label: "00:00" };
  const targetMs = new Date(target).getTime();
  const msLeft = Number.isFinite(targetMs) ? Math.max(targetMs - now, 0) : 0;
  const totalSeconds = Math.ceil(msLeft / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return {
    msLeft,
    expired: msLeft <= 0,
    label: `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
  };
}

function CheckoutInner() {
  const params = useParams<{ orderId: string }>();
  const orderId = params?.orderId ?? "";
  const searchParams = useSearchParams();
  const cancelledReturn = searchParams.get("cancelled") === "1";
  const router = useRouter();
  const { user, refresh: refreshSession } = useAppSession();
  const toast = useToast();
  const { refresh: refreshWishlist } = useWishlist();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [values, setValues] = useState<ShippingForm>(EMPTY_SHIPPING);
  const [savedValues, setSavedValues] = useState<ShippingForm>(EMPTY_SHIPPING);
  const [errors, setErrors] = useState<ShippingErrors>({});
  const [saving, setSaving] = useState(false);
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [payNotice, setPayNotice] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const autoRefreshRef = useRef(false);

  const pendingUnpaid = order?.status === "pending" && order.paymentStatus === "unpaid";
  const countdown = useCountdown(pendingUnpaid ? order?.reservedUntil : null);
  const dirty = order ? !sameShipping(values, savedValues) : false;

  const applyOrder = useCallback((data: Order) => {
    setOrder(data);
    const nextForm = formFromOrder(data);
    setValues(nextForm);
    setSavedValues(nextForm);
    setErrors({});
  }, []);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setLoadError(null);
    setNotFound(false);
    try {
      const response = await api.get<Order>(`/orders/${orderId}`);
      applyOrder(response.data);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) setNotFound(true);
      else setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [orderId, applyOrder]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder, reloadKey]);

  // When the reservation expires, refresh once so the server can expire the order.
  useEffect(() => {
    if (!countdown.expired || !pendingUnpaid) return;
    if (autoRefreshRef.current) return;
    autoRefreshRef.current = true;
    const timer = window.setTimeout(() => {
      autoRefreshRef.current = false;
      setReloadKey((key) => key + 1);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [countdown.expired, pendingUnpaid]);

  const setField = (field: keyof ShippingForm, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
    setPayError(null);
    setPayNotice(null);
  };

  const saveShipping = async (): Promise<boolean> => {
    if (!order) return false;
    const nextErrors = validateShipping(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return false;
    }
    if (!dirty) return true;

    setSaving(true);
    try {
      const response = await api.patch<Order>(`/orders/${order.id}/shipping`, {
        fullName: values.fullName.trim(),
        phone: values.phone.trim(),
        address: values.address.trim(),
        city: values.city.trim(),
        note: values.note.trim(),
      });
      const updated = response.data;
      setOrder((current) => (current ? { ...current, ...updated } : updated));
      const normalised = formFromOrder(updated);
      setValues(normalised);
      setSavedValues(normalised);
      setErrors({});
      setPayNotice(response.message ?? "Delivery details saved.");
      return true;
    } catch (error) {
      if (error instanceof ApiError) {
        const fields = getErrorFields(error) as ShippingErrors;
        if (Object.keys(fields).length > 0) setErrors(fields);
        setPayError(error.message);
        if (error.status === 409) setReloadKey((key) => key + 1);
      } else {
        setPayError(getErrorMessage(error));
      }
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setPayError(null);
    setPayNotice(null);
    const ok = await saveShipping();
    if (ok) toast.success("Delivery details saved. Your reservation was extended by 20 minutes.");
  };

  const handlePay = async () => {
    if (!order || paying || saving) return;
    setPayError(null);
    setPayNotice(null);

    const nextErrors = validateShipping(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setPayError("Please complete your delivery details before paying.");
      return;
    }

    if (dirty) {
      const saved = await saveShipping();
      if (!saved) return;
    }

    setPaying(true);
    try {
      const response = await api.post<{
        url?: string | null;
        sessionId?: string;
        alreadyPaid?: boolean;
        reused?: boolean;
      }>("/payments/checkout-session", { orderId: order.id });
      const result = response.data;
      if (result.url) {
        window.location.assign(result.url);
        return;
      }
      if (result.alreadyPaid) {
        toast.success("This order is already paid.");
        router.replace(`/checkout/result?orderId=${encodeURIComponent(order.id)}`);
        return;
      }
      setPayError("Stripe did not return a checkout link. Please try again.");
    } catch (error) {
      setPayError(getErrorMessage(error));
      if (error instanceof ApiError && error.status === 409) {
        // E.g. the reservation expired or the item is no longer available.
        setReloadKey((key) => key + 1);
      }
    } finally {
      setPaying(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!order || cancelling) return;
    setCancelling(true);
    try {
      const response = await api.post<Order>(`/orders/${order.id}/cancel`);
      setConfirmCancel(false);
      applyOrder(response.data);
      toast.success("Order cancelled. The item is available again.");
      if (user?.role === "seller") void refreshSession();
      void refreshWishlist();
    } catch (error) {
      setConfirmCancel(false);
      setPayError(getErrorMessage(error));
      setReloadKey((key) => key + 1);
    } finally {
      setCancelling(false);
    }
  };

  /* ------------------------------- Loading states ------------------------------ */

  if (loading && !order) {
    return (
      <div className="container-page py-10" role="status" aria-label="Loading checkout">
        <div className="skeleton mb-6 h-5 w-48" />
        <div className="grid gap-7 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)]">
          <div className="space-y-4">
            <div className="skeleton h-28 w-full rounded-2xl" />
            <div className="skeleton h-[380px] w-full rounded-2xl" />
          </div>
          <div className="skeleton h-[420px] w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="container-page py-16">
        <ErrorState
          title="Order not found"
          message="We couldn't find this order for your account. It may belong to a different user, or the link could be mistyped."
        />
        <div className="mt-5 flex justify-center">
          <ButtonLink href="/dashboard/user/orders">Go to my orders</ButtonLink>
        </div>
      </div>
    );
  }

  if (loadError && !order) {
    return (
      <div className="container-page py-16">
        <ErrorState
          title="We couldn't load your checkout"
          message={loadError}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </div>
    );
  }

  if (!order) return null;

  const isPendingUnpaid = order.status === "pending" && order.paymentStatus === "unpaid";
  const isClosed = !isPendingUnpaid;

  /* ------------------------------ Closed / paid states ----------------------------- */

  if (isClosed) {
    const settledPayment = order.paymentStatus === "paid" && order.status === "pending";
    return (
      <div className="container-page py-10">
        <div className="card mx-auto max-w-3xl overflow-hidden">
          <div className="border-b border-line bg-ivory/70 px-6 py-4">
            <p className="eyebrow">Checkout</p>
            <h1 className="mt-1 font-display text-3xl font-medium text-ink">
              {settledPayment
                ? "We're confirming your payment"
                : order.status === "cancelled"
                  ? "This checkout is closed"
                  : order.paymentStatus === "refunded"
                    ? "This order was refunded"
                    : "This order is already paid"}
            </h1>
          </div>
          <div className="p-6">
            {settledPayment ? (
              <Notice tone="info" title="Payment received — settling your order">
                Your payment went through and we&apos;re finalising the order. Check the payment status page to see the
                confirmed order.
              </Notice>
            ) : order.status === "cancelled" ? (
              <Notice tone="info" title="The order was cancelled">
                Unpaid reservations are released automatically after {RESERVATION_MINUTES} minutes (or when you cancel).
                If the item is still available you can start a new order from the listing.
              </Notice>
            ) : order.paymentStatus === "refunded" ? (
              <Notice tone="warning" title="Payment refunded">
                This order was refunded, so there is nothing left to pay here.
              </Notice>
            ) : (
              <Notice tone="success" title="Payment received">
                This order is paid. Follow delivery from your order page.
              </Notice>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <OrderStatusBadge status={order.status} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              {settledPayment ? (
                <ButtonLink href={`/checkout/result?orderId=${encodeURIComponent(order.id)}`} size="md">
                  Check payment status
                </ButtonLink>
              ) : (
                <ButtonLink href={`/dashboard/user/orders/${order.id}`} size="md">
                  View order details
                </ButtonLink>
              )}
              {order.status === "cancelled" ? (
                <ButtonLink href={`/listings/${order.listingId}`} variant="outline" size="md">
                  Back to the listing
                </ButtonLink>
              ) : (
                <ButtonLink href="/dashboard/user/orders" variant="outline" size="md">
                  All my orders
                </ButtonLink>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* --------------------------------- Checkout form -------------------------------- */

  const itemSubtotal = order.amount;
  const total = itemSubtotal;
  const expired = countdown.expired;
  const location = order.listingSnapshot?.location ?? "";

  return (
    <div className="container-page py-8 lg:py-10">
      {/* Stepper */}
      <ol className="mb-7 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12.5px] font-bold">
        {[
          { n: "1", label: "Reserved", done: true },
          { n: "2", label: "Delivery details", current: !expired },
          { n: "3", label: "Payment" },
          { n: "4", label: "Confirmation" },
        ].map((step, index) => (
          <li key={step.n} className="flex items-center gap-2">
            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full text-[11px]",
                step.done ? "bg-forest text-ivory" : step.current ? "bg-marigold text-ink" : "bg-sand text-muted",
              )}
            >
              {step.done ? <CircleCheck className="h-4 w-4" /> : step.n}
            </span>
            <span className={cn(step.done || step.current ? "text-ink" : "text-muted")}>{step.label}</span>
            {index < 3 ? <span aria-hidden="true" className="ml-1 h-px w-6 bg-line sm:w-10" /> : null}
          </li>
        ))}
      </ol>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Secure checkout</p>
          <h1 className="mt-1 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">Almost yours.</h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
            Confirm where the item should be delivered, then pay securely on Stripe. Your item is reserved while you
            finish.
          </p>
        </div>
        <div
          className={cn(
            "inline-flex shrink-0 items-center gap-2.5 self-start rounded-2xl border px-4 py-2.5 sm:self-auto",
            expired ? "border-chili/30 bg-chili-100 text-chili-600" : "border-forest/20 bg-paper text-forest",
          )}
          aria-live="polite"
        >
          <Clock className="h-5 w-5" />
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] opacity-70">
              {expired ? "Reservation expired" : "Reserved for you"}
            </p>
            <p className="font-display text-2xl font-semibold leading-none tabular-nums">
              {expired ? "00:00" : countdown.label}
            </p>
          </div>
        </div>
      </div>

      {cancelledReturn ? (
        <Notice tone="warning" className="mb-5" title="Payment was cancelled">
          No money was taken. Your item is still reserved until the timer runs out — you can try paying again below, or
          cancel the order to release it.
        </Notice>
      ) : null}

      {expired ? (
        <Notice tone="danger" className="mb-5" title="Your reservation has expired">
          The {RESERVATION_MINUTES}-minute hold on this item ran out, so the order is being released. If the listing is
          still available you can reserve it again from the listing page.
        </Notice>
      ) : null}

      {payError ? (
        <Notice tone="danger" className="mb-5" title="Payment could not be started">
          {payError}
        </Notice>
      ) : null}
      {payNotice && !payError ? (
        <Notice tone="success" className="mb-5">
          {payNotice}
        </Notice>
      ) : null}

      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)]">
        <div className="min-w-0 space-y-5">
          {/* Delivery details */}
          <form onSubmit={handleSave} noValidate className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-display text-2xl font-medium text-ink">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest text-xs font-bold text-ivory">
                1
              </span>
              Delivery details
            </h2>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
              The seller uses these details to ship or arrange handover. Only the seller sees them.
            </p>

            {errors.form ? (
              <Notice tone="danger" className="mt-4">
                {errors.form}
              </Notice>
            ) : null}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Recipient full name" htmlFor="ship-fullName" error={errors.fullName} required>
                <Input
                  id="ship-fullName"
                  autoComplete="name"
                  value={values.fullName}
                  onChange={(event) => setField("fullName", event.target.value)}
                  placeholder="e.g. Ayesha Rahman"
                  maxLength={100}
                  invalid={Boolean(errors.fullName)}
                  disabled={expired}
                />
              </Field>
              <Field
                label="Phone number"
                htmlFor="ship-phone"
                error={errors.phone}
                hint="Used for delivery updates."
                required
              >
                <Input
                  id="ship-phone"
                  type="tel"
                  autoComplete="tel"
                  value={values.phone}
                  onChange={(event) => setField("phone", event.target.value)}
                  placeholder="e.g. +880 1712-345678"
                  maxLength={20}
                  invalid={Boolean(errors.phone)}
                  disabled={expired}
                />
              </Field>
            </div>

            <Field
              label="Full delivery address"
              htmlFor="ship-address"
              error={errors.address}
              hint="House / flat, road, block, area and any landmark that helps the seller find you."
              className="mt-4"
              required
            >
              <Textarea
                id="ship-address"
                rows={3}
                autoComplete="street-address"
                value={values.address}
                onChange={(event) => setField("address", event.target.value)}
                placeholder="e.g. Flat 4B, House 12, Road 5, Dhanmondi, Dhaka 1205"
                maxLength={300}
                invalid={Boolean(errors.address)}
                disabled={expired}
              />
            </Field>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="City / town" htmlFor="ship-city" error={errors.city} required>
                <Input
                  id="ship-city"
                  autoComplete="address-level2"
                  value={values.city}
                  onChange={(event) => setField("city", event.target.value)}
                  placeholder="e.g. Dhaka"
                  maxLength={60}
                  invalid={Boolean(errors.city)}
                  disabled={expired}
                />
              </Field>
              <Field label="Delivery note (optional)" htmlFor="ship-note" error={errors.note}>
                <Input
                  id="ship-note"
                  value={values.note}
                  onChange={(event) => setField("note", event.target.value)}
                  placeholder="e.g. Call before arriving"
                  maxLength={300}
                  invalid={Boolean(errors.note)}
                  disabled={expired}
                />
              </Field>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-[12.5px] text-muted">
                {dirty ? "You have unsaved delivery changes." : "Delivery details are saved."}
              </p>
              <Button type="submit" variant="outline" size="md" loading={saving} disabled={!dirty || expired}>
                {saving ? "Saving…" : "Save delivery details"}
              </Button>
            </div>
          </form>

          {/* Pay */}
          <section className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-display text-2xl font-medium text-ink">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest text-xs font-bold text-ivory">
                2
              </span>
              Pay securely with Stripe
            </h2>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
              Paying extends your reservation. You&apos;ll be taken to Stripe&apos;s hosted checkout to enter card
              details, then brought back here for confirmation.
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <Button
                size="lg"
                onClick={handlePay}
                loading={paying}
                disabled={saving || expired}
                className="min-w-[220px] flex-1"
              >
                {!paying ? <CreditCard className="h-[18px] w-[18px]" /> : null}
                {paying ? "Opening secure checkout…" : `Pay ${formatTaka(total)} securely`}
              </Button>
              {!expired ? (
                <Button variant="ghost" size="lg" onClick={() => setConfirmCancel(true)} disabled={paying || cancelling}>
                  Cancel order
                </Button>
              ) : null}
            </div>

            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[12px] font-semibold text-muted">
              <li className="inline-flex items-center gap-1.5">
                <LockKeyhole className="h-4 w-4 text-forest-600" /> 256-bit encrypted
              </li>
              <li className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-forest-600" /> Verified server-side
              </li>
              <li className="inline-flex items-center gap-1.5">
                <ShoppingBag className="h-4 w-4 text-forest-600" /> Stripe test mode friendly
              </li>
            </ul>
            <p className="mt-3 text-[12px] leading-relaxed text-muted">
              Test cards: use <span className="font-mono font-semibold text-ink">4242 4242 4242 4242</span> with any
              future expiry and any CVC when Stripe is in test mode.
            </p>
          </section>

          {expired ? (
            <div className="flex flex-wrap gap-2.5">
              <ButtonLink href={`/listings/${order.listingId}`} size="md">
                <ArrowLeft className="h-4 w-4" /> Back to the listing
              </ButtonLink>
              <Button variant="outline" size="md" onClick={() => setReloadKey((key) => key + 1)}>
                Refresh order status
              </Button>
            </div>
          ) : (
            <Link
              href={`/listings/${order.listingId}`}
              className="inline-flex items-center gap-1.5 text-[13px] font-bold text-forest underline-offset-2 hover:underline"
            >
              <ArrowLeft className="h-4 w-4" /> Back to listing
            </Link>
          )}
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-[124px]">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-line bg-ivory/70 px-5 py-3.5">
              <h2 className="font-display text-xl font-medium text-ink">Order summary</h2>
              <Badge tone="outline">#{order.id.slice(-6).toUpperCase()}</Badge>
            </div>
            <div className="p-5">
              <div className="flex gap-3.5">
                <Link
                  href={`/listings/${order.listingId}`}
                  className="block h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-sand"
                >
                  {order.listingSnapshot?.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={order.listingSnapshot.image}
                      alt={order.listingSnapshot.title}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </Link>
                <div className="min-w-0">
                  <Link
                    href={`/listings/${order.listingId}`}
                    className="line-clamp-2 font-display text-lg font-medium leading-snug text-ink hover:text-forest-700"
                  >
                    {order.listingSnapshot.title}
                  </Link>
                  {location ? (
                    <p className="mt-1 flex items-center gap-1 text-[12.5px] text-muted">
                      <MapPin className="h-3.5 w-3.5" /> {location}
                    </p>
                  ) : null}
                  <p className="mt-1 text-[12.5px] font-semibold text-forest-700">
                    Sold by {order.sellerSnapshot.businessName || order.sellerSnapshot.name}
                  </p>
                </div>
              </div>

              <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Item price</dt>
                  <dd className="font-semibold tabular-nums text-ink">{formatTaka(itemSubtotal)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Delivery</dt>
                  <dd className="font-semibold text-forest-700">Arranged with seller</dd>
                </div>
                <div className="flex items-baseline justify-between border-t border-dashed border-line pt-3">
                  <dt className="font-display text-lg font-medium text-ink">Total due</dt>
                  <dd className="font-display text-2xl font-semibold tabular-nums text-ink">{formatTaka(total)}</dd>
                </div>
              </dl>

              <ul className="mt-5 space-y-2.5 rounded-2xl border border-dashed border-forest/25 bg-forest-50/60 p-3.5 text-[12.5px] leading-relaxed text-ink/80">
                <li className="flex items-start gap-2">
                  <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" /> You&apos;ll complete payment on
                  Stripe&apos;s encrypted checkout page.
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" /> We verify the payment on our
                  server before the seller ships.
                </li>
                <li className="flex items-start gap-2">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" /> Track shipping and confirm delivery
                  from your orders dashboard.
                </li>
              </ul>
            </div>
          </div>

          <p className="mt-3 text-center text-[12px] leading-relaxed text-muted">
            By paying you agree to Bechedaw&apos;s community rules. Need help?{" "}
            <Link href="/contact" className="font-semibold text-forest underline-offset-2 hover:underline">
              Contact support
            </Link>
            .
          </p>
        </aside>
      </div>

      {/* Cancel confirmation */}
      {confirmCancel ? (
        <div
          className="fixed inset-0 z-[140] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-order-title"
        >
          <div className="w-full max-w-md animate-pop rounded-3xl border border-line bg-paper p-6 shadow-lift">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-chili-100 text-chili">
              <TriangleAlert className="h-6 w-6" />
            </div>
            <h2 id="cancel-order-title" className="font-display text-2xl font-medium text-ink">
              Cancel this order?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              No payment has been taken. The item will be released for other buyers and your reservation will end. If
              you still want it later, you&apos;ll need to reserve it again.
            </p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => setConfirmCancel(false)} disabled={cancelling}>
                Keep my reservation
              </Button>
              <Button variant="danger" onClick={handleCancelOrder} loading={cancelling}>
                {cancelling ? "Cancelling…" : "Yes, cancel order"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function CheckoutClient() {
  return (
    <RoleGuard allow={["user", "seller"]}>
      <CheckoutInner />
    </RoleGuard>
  );
}
