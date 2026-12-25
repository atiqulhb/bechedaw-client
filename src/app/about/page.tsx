import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  HandHeart,
  Leaf,
  MessageSquare,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Truck,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { HOW_IT_WORKS_BUYER, HOW_IT_WORKS_SELLER, SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Bechedaw.com is a community marketplace for pre-loved things in Bangladesh — verified sellers, human-reviewed listings and Stripe-protected payments.",
};

function unsplash(id: string, w = 900) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;
}

const HERO_IMAGES = {
  main: unsplash("1555041469-a586c61ea9bc", 900),
  side: unsplash("1512820790803-83ca734da794", 600),
  small: unsplash("1523275335684-37898b6baf30", 500),
};

const STEPS = [
  { n: "01", title: "Seller applies", text: "A future seller shares their business details and NID. Nothing goes live until a person checks it.", icon: Store },
  { n: "02", title: "Admin verifies", text: "Our team reviews the application and approves genuine sellers. Rejected applicants can reapply later.", icon: ShieldCheck },
  { n: "03", title: "Listing is reviewed", text: "Every item is checked against our rules before it appears in the marketplace — no spam, no prohibited goods.", icon: MessageSquare },
  { n: "04", title: "Buyer pays securely", text: "Stripe Checkout handles the payment. Bechedaw confirms it server-side before the seller ships anything.", icon: CreditCard },
  { n: "05", title: "Seller ships, buyer confirms", text: "Orders move from confirmed to shipped to delivered. Only the buyer can confirm delivery.", icon: Truck },
  { n: "06", title: "Review builds trust", text: "After delivery the buyer leaves a rating. It appears on the listing and the seller's public profile.", icon: Star },
];

const VALUES = [
  {
    title: "People over algorithms",
    text: "Every seller is ID-verified and every listing is reviewed by a real person before it goes live. If something looks off, we ask before we publish.",
    icon: BadgeCheck,
  },
  {
    title: "Payments with a safety net",
    text: "Checkout runs on Stripe — we never see or store your card details. Orders are confirmed server-side and refunded automatically if something goes wrong.",
    icon: CreditCard,
  },
  {
    title: "Good things, kept in use",
    text: "A sofa that lasts another ten years is better than a new one. Buying pre-loved keeps useful things in circulation and out of landfill.",
    icon: Leaf,
  },
  {
    title: "Local, face to face",
    text: "From Dhanmondi to Chattogram, sellers and buyers are neighbours. Browse by neighbourhood, arrange a handover, or ship across the country.",
    icon: HandHeart,
  },
];

export default function AboutPage() {
  return (
    <>
      {/* Hero */}
      <section className="paper-grain relative overflow-hidden border-b border-line/70">
        <div className="container-page grid items-center gap-10 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
          <div>
            <span className="stamp border-forest/25 bg-paper/80 text-forest">
              <Sparkles className="h-3.5 w-3.5 text-marigold-600" /> About Bechedaw
            </span>
            <h1 className="mt-5 font-display text-[40px] font-medium leading-[1.04] tracking-[-0.03em] text-ink sm:text-6xl">
              A marketplace that feels like your{" "}
              <span className="italic text-forest-700">neighbourhood</span>, not a gamble.
            </h1>
            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-ink/75">
              Bechedaw.com began with a simple observation: buying and selling second-hand online in Bangladesh
              should not require trusting a stranger&apos;s word. So we built a community marketplace where every
              seller is verified, every listing is reviewed, and every payment is protected.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <ButtonLink href="/listings" size="lg">
                Start browsing <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/become-seller" variant="outline" size="lg">
                Sell on Bechedaw
              </ButtonLink>
            </div>
          </div>

          <div className="relative mx-auto h-[360px] w-full max-w-[480px] sm:h-[440px]">
            <div
              aria-hidden="true"
              className="paper-dots absolute -right-4 -top-2 h-36 w-36 rounded-full opacity-60"
            />
            <div className="absolute right-0 top-0 h-[72%] w-[62%] overflow-hidden rounded-t-full rounded-b-[2rem] border-[6px] border-paper bg-sand shadow-lift">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={HERO_IMAGES.main} alt="A pre-loved sofa in a warm living room" className="h-full w-full object-cover" />
            </div>
            <div className="arch-sm absolute bottom-0 left-0 h-[52%] w-[46%] overflow-hidden border-[6px] border-paper bg-sand shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={HERO_IMAGES.side} alt="A shelf of second-hand books" className="h-full w-full object-cover" />
            </div>
            <div className="absolute left-[38%] top-3 h-24 w-24 overflow-hidden rounded-full border-[5px] border-paper shadow-card sm:h-28 sm:w-28">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={HERO_IMAGES.small} alt="A wristwatch" className="h-full w-full object-cover" />
            </div>
            <div className="absolute bottom-[22%] right-[2%] rotate-2 rounded-2xl border border-line bg-paper px-4 py-3 shadow-lift">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                <ShieldCheck className="h-4 w-4 text-forest-600" /> Buyer protection
              </p>
              <p className="mt-1 font-display text-lg font-medium text-ink">Paid only via Stripe</p>
            </div>
          </div>
        </div>
      </section>

      {/* Story stats */}
      <section className="container-page pt-14 sm:pt-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Users, title: "Community first", text: "Built for neighbours, students, families and small businesses across Bangladesh." },
            { icon: ShieldCheck, title: "Human-reviewed", text: "Every listing passes an admin check before it becomes visible in the marketplace." },
            { icon: CreditCard, title: "Stripe-secured", text: "Card payments are processed by Stripe. Refunds are recorded and audited." },
            { icon: PackageCheck, title: "Tracked orders", text: "From payment to delivery, every step is timestamped and visible in your dashboard." },
          ].map((item) => (
            <div key={item.title} className="card p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                <item.icon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-display text-xl font-medium text-ink">{item.title}</h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Mission */}
      <section className="container-page pt-16 sm:pt-20">
        <div className="grid gap-8 rounded-[2rem] border border-line bg-sand/60 p-6 sm:p-10 lg:grid-cols-[0.9fr_1.3fr] lg:items-center">
          <div>
            <p className="eyebrow">Our mission</p>
            <h2 className="mt-2 font-display text-3xl font-medium leading-tight tracking-tight text-ink sm:text-4xl">
              Make second-hand the first choice for good things.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ink/75">
              Bangladesh has an extraordinary culture of reuse — passed-down furniture, repaired electronics, carefully
              kept books. Bechedaw exists to give that culture a safe, modern home online, with the trust layer that
              classifieds never had.
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-ink/75">
              We are a small team of buyers, sellers and builders. We earn trust one verified seller, one reviewed
              listing and one delivered order at a time.
            </p>
          </div>
          <div className="space-y-3">
            {VALUES.map((value) => (
              <div key={value.title} className="flex items-start gap-4 rounded-2xl border border-line bg-paper p-4 shadow-paper">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-marigold-100 text-[#7a5205]">
                  <value.icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold leading-snug text-ink">{value.title}</h3>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{value.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How buying works */}
      <section id="how-it-works" className="container-page scroll-mt-28 pt-16 sm:pt-20">
        <div className="mb-7 max-w-2xl">
          <p className="eyebrow">For buyers</p>
          <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            Three calm steps from “I like that” to “it&apos;s mine”.
          </h2>
        </div>
        <ol className="grid gap-4 md:grid-cols-3">
          {HOW_IT_WORKS_BUYER.map((step, index) => {
            const Icon = [Search, CreditCard, PackageCheck][index] ?? Search;
            return (
              <li key={step.step} className="card relative p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-4xl font-light italic text-marigold-600">{step.step}</span>
                </div>
                <h3 className="mt-4 font-display text-2xl font-medium leading-snug text-ink">{step.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{step.text}</p>
              </li>
            );
          })}
        </ol>

        <div className="mt-5 rounded-2xl border border-dashed border-forest/25 bg-forest-50/60 px-5 py-4 text-[13.5px] leading-relaxed text-ink/80">
          <strong className="font-bold text-forest-700">How Buy Now stays fair:</strong> tapping Buy Now reserves the
          item for 20 minutes while you complete checkout. If you change your mind or the payment doesn&apos;t finish,
          the reservation expires and the listing becomes available to others again. You can also cancel an unpaid order
          from your dashboard at any time.
        </div>
      </section>

      {/* How selling works */}
      <section className="container-page pt-16 sm:pt-20">
        <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">For sellers</p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
              Verified, reviewed and ready for your first sale.
            </h2>
          </div>
          <ButtonLink href="/become-seller" variant="outline" size="md">
            Apply to sell <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </div>
        <ol className="grid gap-4 md:grid-cols-3">
          {HOW_IT_WORKS_SELLER.map((step, index) => {
            const Icon = [BadgeCheck, MessageSquare, PackageCheck][index] ?? BadgeCheck;
            return (
              <li key={step.step} className="card relative p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-marigold-100 text-[#7a5205]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-4xl font-light italic text-forest-600">{step.step}</span>
                </div>
                <h3 className="mt-4 font-display text-2xl font-medium leading-snug text-ink">{step.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{step.text}</p>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Trust journey */}
      <section className="container-page pt-16 sm:pt-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-forest px-5 py-10 text-ivory sm:px-10 sm:py-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.08]"
            style={{ backgroundImage: "radial-gradient(#f7f1e5 1px, transparent 1px)", backgroundSize: "20px 20px" }}
          />
          <div className="relative max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-marigold">The trust journey</p>
            <h2 className="mt-2 font-display text-3xl font-medium leading-tight tracking-tight text-ivory sm:text-4xl">
              What happens between “Sign up” and “Delivered”.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ivory/70">
              Every role on Bechedaw has a part to play. Here is the full path an item takes through the marketplace.
            </p>
          </div>
          <ol className="relative mt-8 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((step) => (
              <li key={step.n} className="rounded-2xl border border-ivory/12 bg-ivory/[0.06] p-4 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-marigold text-ink">
                    <step.icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-2xl font-light italic text-marigold">{step.n}</span>
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold text-ivory">{step.title}</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-ivory/70">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page pt-16 sm:pt-20">
        <div className="flex flex-col items-start justify-between gap-5 rounded-[2rem] border border-marigold/35 bg-marigold-100 px-6 py-9 sm:px-10 lg:flex-row lg:items-center">
          <div>
            <p className="eyebrow">Join the community</p>
            <h2 className="mt-2 max-w-xl font-display text-3xl font-medium leading-tight tracking-tight text-ink sm:text-4xl">
              Find something good today — or give something good a second home.
            </h2>
            <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-ink/70">
              Questions about a purchase or a seller application? Our team is one message away at{" "}
              <a href={`mailto:${SITE.email}`} className="font-bold text-forest underline underline-offset-2">
                {SITE.email}
              </a>
              .
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <ButtonLink href="/listings" size="lg">
              Browse listings
            </ButtonLink>
            <ButtonLink href="/contact" variant="outline" size="lg" className="border-forest/30 bg-paper/60">
              Contact us
            </ButtonLink>
          </div>
        </div>
        <p className="mt-6 text-center text-[12.5px] text-muted">
          Prefer to read the fine print?{" "}
          <Link href="/contact" className="font-semibold text-forest underline-offset-2 hover:underline">
            Ask us anything
          </Link>
          .
        </p>
      </section>
    </>
  );
}
