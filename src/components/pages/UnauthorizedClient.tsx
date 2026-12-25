"use client";

import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { useAppSession } from "@/components/providers";

type HomeHint = "admin" | "seller" | "user";

function safeHome(value: string | null): string {
  if (value === "/dashboard/admin" || value === "/dashboard/seller" || value === "/dashboard/user") return value;
  return "";
}

export function UnauthorizedClient() {
  const searchParams = useSearchParams();
  const { user } = useAppSession();

  const requested = searchParams.get("from");
  const home = safeHome(searchParams.get("home"));
  const role = user?.role;

  let title = "You don't have access to this area.";
  let description =
    "This page is restricted to a different type of Bechedaw account. You're signed in, but your current role can't open it.";
  if (requested?.startsWith("/dashboard/admin") || home === "/dashboard/admin") {
    title = "This is the admin console.";
    description =
      "Admin tools — listing moderation, seller verification, user management and refunds — are only available to Bechedaw administrators.";
  } else if (requested?.startsWith("/dashboard/seller") || home === "/dashboard/seller") {
    title = "This area is for approved sellers.";
    description =
      "The seller studio is available once an admin approves your seller application. Until then you can keep browsing, saving items and tracking orders from your buyer dashboard.";
  }

  return (
    <div className="container-page flex min-h-[64vh] items-center justify-center py-16">
      <div className="card relative w-full max-w-2xl overflow-hidden p-7 text-center sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-forest via-marigold to-chili"
        />
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-marigold-100 text-[#7a5205]">
          <LockKeyhole className="h-8 w-8" />
        </div>
        <p className="eyebrow">403 · Unauthorized</p>
        <h1 className="mt-2 font-display text-4xl font-medium leading-tight tracking-tight text-ink sm:text-[44px]">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-muted">{description}</p>

        {requested ? (
          <p className="mx-auto mt-4 max-w-md truncate rounded-full border border-line bg-ivory px-4 py-1.5 text-[12px] font-semibold text-muted">
            Requested page: <span className="text-ink/80">{requested}</span>
          </p>
        ) : null}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          {home ? (
            <ButtonLink href={home} size="lg">
              Go to my dashboard
            </ButtonLink>
          ) : null}
          {!user ? (
            <ButtonLink href="/login" size="lg">
              Sign in with another account
            </ButtonLink>
          ) : null}
          <ButtonLink href="/" variant="outline" size="lg">
            <ArrowLeft className="h-4 w-4" /> Back to home
          </ButtonLink>
        </div>

        {user ? (
          <div className="mx-auto mt-8 flex max-w-md items-center gap-3 rounded-2xl border border-line bg-ivory/70 p-3.5 text-left">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest-50 text-forest-700">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">Signed in as {user.name}</p>
              <p className="truncate text-xs text-muted">
                {user.email} · role: <span className="font-semibold capitalize">{role}</span>
                {role === "seller" && user.sellerStatus && user.sellerStatus !== "approved"
                  ? ` (${user.sellerStatus})`
                  : ""}
              </p>
            </div>
          </div>
        ) : null}

        <p className="mt-6 text-[12.5px] leading-relaxed text-muted">
          Need a different kind of account?{" "}
          <Link href="/become-seller" className="font-bold text-forest underline-offset-2 hover:underline">
            Apply to become a seller
          </Link>{" "}
          or{" "}
          <Link href="/contact" className="font-bold text-forest underline-offset-2 hover:underline">
            contact support
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
