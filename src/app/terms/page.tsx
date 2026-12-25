import { ArrowLeft, CreditCard, Scale, ShieldCheck, Store, UserCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Read the community rules, buyer protection policies, seller verification standards and terms for using Bechedaw.com.",
};

const SECTIONS = [
  {
    icon: UserCheck,
    title: "1. Accounts and eligibility",
    paragraphs: [
      "You must provide accurate information when creating a Bechedaw.com account and keep your login credentials secure. Each email address may hold one account.",
      "Accounts are role-based: Buyer (user), Seller (verified seller) and Administrator. Attempting to bypass role restrictions, manipulate order amounts, or access another user's records will result in account suspension.",
    ],
  },
  {
    icon: Store,
    title: "2. Seller verification and listings",
    paragraphs: [
      "Sellers must submit valid business details and a clear supporting identity document (such as a National ID) before their seller dashboard is unlocked. Documents are stored privately and reviewed strictly by platform administrators.",
      "All new and edited listings enter a pending state for human moderation. Prohibited, counterfeit, dangerous or misleading items are rejected or removed. Sellers are responsible for accurately describing condition, flaws, price and location.",
    ],
  },
  {
    icon: CreditCard,
    title: "3. Orders, reservations and payments",
    paragraphs: [
      "Selecting Buy Now places a temporary 20-minute reservation on the item so two buyers cannot pay for the same listing simultaneously. Final prices are always verified from the database on the server.",
      "Online payments are processed through Stripe. Bechedaw.com never stores card numbers. Orders are marked confirmed only after server-side payment verification. Duplicate payments for the same order are automatically prevented.",
      "Paid orders move from confirmed to shipped and delivered. Refunds for eligible disputes or failed fulfilments are handled by platform administrators and recorded in the transaction ledger.",
    ],
  },
  {
    icon: ShieldCheck,
    title: "4. Reviews, trust and community safety",
    paragraphs: [
      "Only buyers who have received a delivered order may leave a review, and only one review is allowed per order. Reviews must be honest, relevant and free from harassment or spam.",
      "Administrators may remove abusive or fraudulent reviews and suspend or ban accounts that violate these guidelines.",
    ],
  },
  {
    icon: Scale,
    title: "5. Privacy, AI assistant and liability",
    paragraphs: [
      "Personal contact and delivery details are shared only with the opposing party on a confirmed order and platform administrators when needed for support or moderation.",
      "The Bechedaw Assistant provides recommendations grounded in live marketplace listings and general platform guidance. Always verify item details directly on the listing page before purchasing.",
      "We may update these terms as the marketplace evolves. Continued use of Bechedaw.com indicates acceptance of the latest published terms.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="paper-grain">
      <div className="container-page py-10 lg:py-14">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-forest underline-offset-2 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>

        <header className="mt-5 max-w-3xl">
          <p className="eyebrow">Policies &amp; guidelines</p>
          <h1 className="mt-1.5 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
            Terms of Service
          </h1>
          <p className="mt-3 text-[15.5px] leading-relaxed text-muted">
            Plain-language rules designed to keep buying and selling on Bechedaw.com honest, predictable and safe for
            everyone in the community.
          </p>
          <p className="mt-3 inline-flex rounded-full border border-line bg-paper px-3.5 py-1 text-[12px] font-semibold text-muted">
            Last updated: December 2026
          </p>
        </header>

        <div className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-4">
            {SECTIONS.map((section) => (
              <section key={section.title} className="card p-6 sm:p-7">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                    <section.icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-2xl font-medium leading-snug text-ink">{section.title}</h2>
                    <div className="mt-3 space-y-3 text-[14.5px] leading-relaxed text-ink/80">
                      {section.paragraphs.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            ))}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-[124px] lg:self-start">
            <div className="rounded-2xl bg-forest p-6 text-ivory">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-marigold">Questions?</p>
              <h2 className="mt-2 font-display text-2xl font-medium leading-snug">
                Need clarification on a rule or dispute?
              </h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-ivory/75">
                Our support team reviews every report and order inquiry personally.
              </p>
              <Link
                href="/contact"
                className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-marigold px-5 text-sm font-bold text-ink transition hover:bg-marigold-600"
              >
                Contact support
              </Link>
              <p className="mt-4 text-[12px] text-ivory/60">
                Or email{" "}
                <a href={`mailto:${SITE.email}`} className="font-semibold text-ivory underline underline-offset-2">
                  {SITE.email}
                </a>
              </p>
            </div>

            <div className="card p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Helpful links</p>
              <ul className="mt-3 space-y-2 text-sm font-semibold text-forest">
                <li>
                  <Link href="/about#how-it-works" className="hover:underline">
                    How Bechedaw works →
                  </Link>
                </li>
                <li>
                  <Link href="/become-seller" className="hover:underline">
                    Become a verified seller →
                  </Link>
                </li>
                <li>
                  <Link href="/listings" className="hover:underline">
                    Browse approved listings →
                  </Link>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
