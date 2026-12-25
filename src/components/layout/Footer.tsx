import { ArrowUpRight, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { CopyrightYear } from "@/components/layout/CopyrightYear";
import { NewsletterForm } from "@/components/layout/NewsletterForm";
import { SITE } from "@/lib/constants";

const COLUMNS = [
  {
    title: "Marketplace",
    links: [
      { href: "/listings", label: "Browse listings" },
      { href: "/listings?sort=popular", label: "Trending finds" },
      { href: "/dashboard/user/wishlist", label: "Your wishlist" },
      { href: "/dashboard/user/orders", label: "Track an order" },
    ],
  },
  {
    title: "Selling",
    links: [
      { href: "/become-seller", label: "Become a seller" },
      { href: "/dashboard/seller", label: "Seller dashboard" },
      { href: "/about#how-it-works", label: "How Bechedaw works" },
      { href: "/about#safety", label: "Seller guidelines" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/contact", label: "Contact & support" },
      { href: "/terms", label: "Terms of service" },
      { href: "/register", label: "Create an account" },
    ],
  },
] as const;

function XLogoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className={className}>
      <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1V11H7.6v3h2.7v8h3.2z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" className={className}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

const SOCIAL_LINKS = [
  { href: "https://x.com", label: "Follow Bechedaw on X", Icon: XLogoIcon },
  { href: "https://facebook.com", label: "Follow Bechedaw on Facebook", Icon: FacebookIcon },
  { href: "https://instagram.com", label: "Follow Bechedaw on Instagram", Icon: InstagramIcon },
] as const;

export function Footer() {
  return (
    <footer className="relative mt-24 overflow-hidden bg-forest text-ivory">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: "radial-gradient(#f7f1e5 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      />
      <div className="container-page relative py-14">
        {/* Newsletter banner */}
        <div className="mb-12 flex flex-col gap-5 rounded-3xl border border-ivory/12 bg-ivory/[0.05] p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-lg">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-marigold">Stay in the loop</p>
            <h2 className="mt-1.5 font-display text-2xl font-medium leading-snug text-ivory sm:text-[26px]">
              Get a weekly roundup of fresh pre-loved finds.
            </h2>
            <p className="mt-1 text-sm text-ivory/65">
              Zero spam — just curated drops from verified sellers across Bangladesh.
            </p>
          </div>
          <NewsletterForm />
        </div>

        <div className="grid gap-10 lg:grid-cols-[1.25fr_2fr]">
          <div className="max-w-sm">
            <Logo variant="light" size="md" />
            <p className="mt-4 text-sm leading-relaxed text-ivory/70">
              A neighbourhood marketplace for good things that deserve a second home. Every seller is verified, every
              listing is reviewed by a person, and every payment is protected.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-ivory/15 bg-ivory/5 px-3.5 py-1.5 text-[12px] font-semibold text-ivory/85">
              <ShieldCheck className="h-4 w-4 text-marigold" />
              Payments secured by Stripe
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-ivory/70">
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-marigold" /> {SITE.address}
              </li>
              <li>
                <a href={`mailto:${SITE.email}`} className="flex items-center gap-2.5 hover:text-ivory">
                  <Mail className="h-4 w-4 shrink-0 text-marigold" /> {SITE.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-marigold" /> {SITE.phone}
              </li>
            </ul>

            <div className="mt-6 flex items-center gap-2">
              {SOCIAL_LINKS.map(({ href, label, Icon }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ivory/15 bg-ivory/[0.06] text-ivory/80 transition hover:border-marigold hover:bg-marigold hover:text-ink"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-marigold">{column.title}</p>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="group inline-flex items-center gap-1 text-sm text-ivory/75 transition hover:text-ivory"
                      >
                        {link.label}
                        <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-ivory/12 pt-6 text-[12.5px] text-ivory/55 sm:flex-row sm:items-center">
          <p>© <CopyrightYear /> Bechedaw.com — Buy and sell with confidence, close to home.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/terms" className="hover:text-ivory">
              Terms
            </Link>
            <span className="flex items-center gap-1.5">
              Built for communities across Bangladesh
              <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-chili" />
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
