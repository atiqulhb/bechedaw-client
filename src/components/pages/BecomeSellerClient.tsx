"use client";

import {
  ArrowRight,
  BadgeCheck,
  Check,
  CircleCheck,
  Clock,
  CreditCard,
  FileText,
  IdCard,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Truck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAppSession } from "@/components/providers";
import { ButtonLink } from "@/components/ui/Button";
import { HOW_IT_WORKS_SELLER } from "@/lib/constants";
import { cn } from "@/lib/format";

function unsplash(id: string, w = 800) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;
}

const SELLER_IMAGES = {
  desk: unsplash("1518455027359-f3f8164ba6bd", 900),
  jacket: unsplash("1551028719-00167b16eac5", 600),
  guitar: unsplash("1510915361894-db8b60106cb1", 500),
};

const BENEFITS = [
  {
    icon: Users,
    title: "Buyers who trust the platform",
    text: "Because every seller is verified and every listing reviewed, buyers arrive ready to purchase instead of haggling.",
  },
  {
    icon: CreditCard,
    title: "Secure Stripe payouts flow",
    text: "Buyers pay through Stripe Checkout. Paid orders show up in your sales dashboard with delivery details attached.",
  },
  {
    icon: Truck,
    title: "A clear fulfilment flow",
    text: "Mark an order shipped, then the buyer confirms delivery. Everything is timestamped so there is never any confusion.",
  },
  {
    icon: Star,
    title: "A reputation you own",
    text: "Verified reviews from delivered orders build your public seller profile and help your listings stand out.",
  },
];

const REQUIREMENTS = [
  "A valid National ID (NID) or supporting business document to upload during the application",
  "A short description of what you sell and how you source it",
  "Honest, clear photos and descriptions for every listing you publish",
  "Prompt shipping or handover once an order is paid, and replies to buyer questions",
];

const SELLER_FAQS = [
  {
    q: "Is it free to sell on Bechedaw?",
    a: "Yes — applying is free and there is no listing fee. Buyers pay through Stripe at checkout, and an admin can issue a refund if an order is cancelled before delivery.",
  },
  {
    q: "How long does seller verification take?",
    a: "An admin reviews every application by hand, usually within one business day. You'll get an in-app notification and an email once a decision is made.",
  },
  {
    q: "Why was my application rejected? Can I reapply?",
    a: "Applications are usually rejected when the business description is unclear or the document can't be verified. You'll see the reason on your application page, and you can submit a new, improved application as a buyer account.",
  },
  {
    q: "When does my listing go live?",
    a: "New and edited listings enter the moderation queue as “Under review”. Once an admin approves, the listing becomes public. If something needs changing, you'll see the reason and can edit and resubmit it.",
  },
  {
    q: "How do I get paid, and when should I ship?",
    a: "The buyer pays through Stripe at checkout. Once payment is confirmed you'll receive a notification, the order appears in your Sales dashboard with the delivery address, and you can mark it shipped. Ship promptly after payment — ideally within 2–3 business days.",
  },
  {
    q: "Can I edit a listing after publishing?",
    a: "Yes, while it isn't sold or reserved. Edits send the listing back to review so an admin can check the changes. Sold listings stay locked as a record of the sale.",
  },
];

function useCta() {
  const { user, isLoading } = useAppSession();

  if (isLoading) {
    return { kind: "loading" as const, primaryHref: "/register?type=seller", primaryLabel: "Get started" };
  }
  if (!user) {
    return {
      kind: "guest" as const,
      primaryHref: "/register?type=seller",
      primaryLabel: "Create a seller account",
      secondaryHref: "/login?next=/dashboard/user/become-seller",
      secondaryLabel: "I already have an account",
      note: "Takes about 2 minutes. You'll fill in your business details and upload your NID right after signing up.",
    };
  }
  if (user.role === "admin") {
    return {
      kind: "admin" as const,
      primaryHref: "/dashboard/admin/seller-applications",
      primaryLabel: "Review seller applications",
      note: "You're signed in as an administrator. Admin accounts don't sell or buy — review incoming seller applications instead.",
    };
  }
  if (user.role === "seller" && user.sellerStatus === "approved") {
    return {
      kind: "approved" as const,
      primaryHref: "/dashboard/seller",
      primaryLabel: "Go to your seller dashboard",
      secondaryHref: "/dashboard/seller/listings/create",
      secondaryLabel: "Create a listing",
      note: "You're an approved seller. Head to the seller studio to create listings and fulfil orders.",
    };
  }
  if (user.role === "seller" && user.sellerStatus === "pending") {
    return {
      kind: "pending" as const,
      primaryHref: "/dashboard/user/become-seller",
      primaryLabel: "View your application status",
      note: "Your seller account is pending verification. Track your application and see admin notes on the application page.",
    };
  }
  return {
    kind: "applicant" as const,
    primaryHref: "/dashboard/user/become-seller",
    primaryLabel: "Start your seller application",
    note:
      user.sellerStatus === "rejected"
        ? "Your previous application wasn't approved. Open the application page to read the admin's note and submit an updated application."
        : "You're signed in as a buyer. Submit your business details and NID to apply — the form takes a few minutes.",
  };
}

export function BecomeSellerClient() {
  const cta = useCta();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* Hero */}
      <section className="paper-grain relative overflow-hidden border-b border-line/70">
        <div className="container-page grid items-center gap-12 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
          <div>
            <span className="stamp border-forest/25 bg-paper/80 text-forest">
              <Store className="h-3.5 w-3.5 text-marigold-600" /> Sell with us
            </span>
            <h1 className="mt-5 font-display text-[40px] font-medium leading-[1.04] tracking-[-0.03em] text-ink sm:text-6xl">
              Turn good things into{" "}
              <span className="relative inline-block italic text-forest-700">
                someone&apos;s next favourite
                <svg
                  aria-hidden="true"
                  viewBox="0 0 360 14"
                  preserveAspectRatio="none"
                  className="absolute -bottom-2 left-0 h-3 w-full text-marigold"
                >
                  <path
                    d="M4 9.5C66 3.5 172 2 356 7.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              .
            </h1>
            <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-ink/75">
              Become a verified Bechedaw seller and reach buyers across Bangladesh who are ready to pay securely. Every
              seller is verified by a person, every listing is reviewed, and every order arrives with the buyer&apos;s
              delivery details.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <ButtonLink href={cta.primaryHref} size="lg">
                {cta.primaryLabel} <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              {cta.secondaryHref ? (
                <ButtonLink href={cta.secondaryHref} variant="outline" size="lg">
                  {cta.secondaryLabel}
                </ButtonLink>
              ) : null}
            </div>
            {cta.note ? <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-muted">{cta.note}</p> : null}

            <div className="mt-9 grid max-w-lg grid-cols-3 gap-4 border-t border-line/80 pt-6">
              {[
                { icon: BadgeCheck, k: "Verified sellers", v: "ID-checked" },
                { icon: Sparkles, k: "Listing review", v: "By a human" },
                { icon: ShieldCheck, k: "Checkout", v: "Stripe secure" },
              ].map((item) => (
                <div key={item.k}>
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                    <item.icon className="h-3.5 w-3.5 text-marigold-600" /> {item.k}
                  </p>
                  <p className="mt-1 font-display text-lg font-medium text-ink">{item.v}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Collage */}
          <div className="relative mx-auto h-[380px] w-full max-w-[480px] sm:h-[460px]">
            <div aria-hidden="true" className="absolute left-2 top-4 h-[82%] w-[64%] -rotate-2 rounded-t-full rounded-b-[2rem] bg-forest-50" />
            <div aria-hidden="true" className="paper-dots absolute -right-2 bottom-6 h-36 w-36 rounded-full opacity-70" />
            <div className="absolute left-0 top-0 h-[78%] w-[62%] overflow-hidden rounded-t-full rounded-b-[2rem] border-[6px] border-paper bg-sand shadow-lift">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SELLER_IMAGES.desk} alt="A tidy wooden study desk with a lamp" className="h-full w-full object-cover" />
            </div>
            <div className="arch-sm absolute bottom-0 right-2 h-[44%] w-[44%] overflow-hidden border-[6px] border-paper bg-sand shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SELLER_IMAGES.jacket} alt="A pre-loved denim jacket on a hanger" className="h-full w-full object-cover" />
            </div>
            <div className="absolute right-[30%] top-2 h-24 w-24 overflow-hidden rounded-full border-[5px] border-paper shadow-card sm:h-28 sm:w-28">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SELLER_IMAGES.guitar} alt="An acoustic guitar" className="h-full w-full object-cover" />
            </div>
            <div className="absolute bottom-[10%] right-0 z-10 w-[190px] rotate-2 rounded-2xl border border-line bg-paper p-3.5 shadow-lift">
              <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-forest-700">
                <CircleCheck className="h-4 w-4" /> Seller approved
              </p>
              <p className="mt-1 font-display text-lg font-medium leading-tight text-ink">You&apos;re ready to list</p>
              <p className="mt-1 text-[11.5px] leading-snug text-muted">An admin verified your NID and business details.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="container-page pt-14 sm:pt-16">
        <div className="mb-6 max-w-2xl">
          <p className="eyebrow">Why sell on Bechedaw</p>
          <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            Built for sellers who take pride in what they pass on.
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((benefit) => (
            <div key={benefit.title} className="card p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                <benefit.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-xl font-medium leading-snug text-ink">{benefit.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{benefit.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Steps + requirements */}
      <section className="container-page pt-16 sm:pt-20">
        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.9fr]">
          <div>
            <p className="eyebrow">How it works</p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
              From application to first sale.
            </h2>
            <ol className="mt-6 space-y-4">
              {HOW_IT_WORKS_SELLER.map((step, index) => (
                <li key={step.step} className="card flex items-start gap-4 p-5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-marigold-100 font-display text-2xl font-light italic text-[#7a5205]">
                    {step.step}
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-medium leading-snug text-ink">{step.title}</h3>
                    <p className="mt-1 text-[14px] leading-relaxed text-muted">{step.text}</p>
                    {index === 0 ? (
                      <p className="mt-2.5 rounded-xl bg-ivory px-3.5 py-2.5 text-[13px] leading-relaxed text-ink/75">
                        You&apos;ll share: <strong className="font-bold">business name</strong>, a{" "}
                        <strong className="font-bold">description of what you sell</strong>, and a scan or photo of your{" "}
                        <strong className="font-bold">NID / supporting document</strong>.
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <aside className="space-y-4">
            <div className="rounded-[1.5rem] bg-forest p-6 text-ivory">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-marigold text-ink">
                <FileText className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-display text-2xl font-medium leading-snug">What you&apos;ll need to apply</h2>
              <ul className="mt-4 space-y-3">
                {REQUIREMENTS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-ivory/85">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-marigold/20 text-marigold">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-5 flex items-start gap-2 rounded-xl border border-ivory/15 bg-ivory/[0.06] px-3.5 py-3 text-[12.5px] leading-relaxed text-ivory/70">
                <IdCard className="mt-0.5 h-4 w-4 shrink-0 text-marigold" />
                Your NID is stored privately and is only visible to admins during verification. It is never shown on your
                public seller profile.
              </p>
            </div>

            <div className="card p-5">
              <h3 className="flex items-center gap-2 font-display text-xl font-medium text-ink">
                <Clock className="h-5 w-5 text-forest-600" /> What happens after you apply
              </h3>
              <ol className="mt-3 space-y-3 text-[13.5px] leading-relaxed text-ink/75">
                <li className="flex gap-2.5">
                  <span className="font-bold text-forest-700">1.</span> Your application appears in the admin queue and
                  your account shows “Pending approval”.
                </li>
                <li className="flex gap-2.5">
                  <span className="font-bold text-forest-700">2.</span> An admin reviews your details and document,
                  then approves or rejects with a written reason.
                </li>
                <li className="flex gap-2.5">
                  <span className="font-bold text-forest-700">3.</span> On approval you get a notification and the
                  seller dashboard unlocks. Create your first listing — it goes live after review.
                </li>
              </ol>
            </div>
          </aside>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-page pt-16 sm:pt-20">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 text-center">
            <p className="eyebrow">Seller questions</p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
              Everything you might be wondering.
            </h2>
          </div>
          <div className="space-y-2.5">
            {SELLER_FAQS.map((faq, index) => {
              const open = openFaq === index;
              return (
                <div key={faq.q} className={cn("card overflow-hidden transition", open && "border-forest/25")}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : index)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="font-display text-lg font-semibold leading-snug text-ink">{faq.q}</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-forest transition",
                        open && "rotate-45 border-forest bg-forest text-ivory",
                      )}
                    >
                      +
                    </span>
                  </button>
                  {open ? (
                    <p className="border-t border-line/70 px-5 py-4 text-[14px] leading-relaxed text-ink/75">{faq.a}</p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="container-page pt-16 sm:pt-20">
        <div className="relative overflow-hidden rounded-[2rem] border border-marigold/35 bg-marigold-100 px-6 py-10 text-center sm:px-10 sm:py-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full border-[26px] border-marigold/25"
          />
          <div className="relative mx-auto max-w-2xl">
            <p className="eyebrow">Ready when you are</p>
            <h2 className="mt-2 font-display text-3xl font-medium leading-tight tracking-tight text-ink sm:text-[40px]">
              Your first sale starts with a verified seller account.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-ink/75">{cta.note ?? "Apply in a few minutes. An admin reviews every application by hand."}</p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
              <ButtonLink href={cta.primaryHref} size="lg">
                {cta.primaryLabel} <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/listings" variant="outline" size="lg" className="border-forest/30 bg-paper/60">
                Browse the marketplace
              </ButtonLink>
            </div>
            <p className="mt-5 text-[12.5px] text-ink/60">
              Still unsure?{" "}
              <Link href="/about" className="font-bold text-forest underline underline-offset-2">
                Read how Bechedaw works
              </Link>{" "}
              or{" "}
              <Link href="/contact" className="font-bold text-forest underline underline-offset-2">
                ask us a question
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
