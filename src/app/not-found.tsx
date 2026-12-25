import { ArrowRight, Compass, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you were looking for has moved or no longer exists on Bechedaw.com.",
};

const SUGGESTED_LINKS = [
  { href: "/listings", label: "Browse all listings", hint: "Every live item in one place" },
  { href: "/about", label: "How Bechedaw works", hint: "Buying, selling and buyer protection" },
  { href: "/become-seller", label: "Become a seller", hint: "Get verified and start listing" },
  { href: "/contact", label: "Contact support", hint: "We usually reply within a day" },
];

export default function NotFound() {
  return (
    <div className="paper-grain relative overflow-hidden">
      <div className="container-page flex min-h-[68vh] flex-col items-center justify-center py-16 text-center sm:py-20">
        <div className="relative mb-6">
          <span className="font-display text-[110px] font-semibold leading-none tracking-tighter text-forest sm:text-[150px]">
            4
          </span>
          <span className="relative mx-1 inline-flex h-[86px] w-[86px] items-center justify-center rounded-full border-[5px] border-marigold bg-ivory align-middle shadow-paper sm:h-[112px] sm:w-[112px]">
            <Compass className="h-11 w-11 text-forest-700 sm:h-14 sm:w-14" strokeWidth={1.5} />
          </span>
          <span className="font-display text-[110px] font-semibold leading-none tracking-tighter text-forest sm:text-[150px]">
            4
          </span>
        </div>

        <span className="stamp border-forest/25 bg-paper text-forest">
          <Search className="h-3.5 w-3.5 text-marigold-600" /> Page not found
        </span>
        <h1 className="mt-4 max-w-2xl font-display text-4xl font-medium leading-[1.08] tracking-tight text-ink sm:text-5xl">
          This shelf is empty — the page may have found a new home.
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-[15.5px] leading-relaxed text-muted">
          The link might be mistyped, the listing could have sold, or the page may have been moved. Let&apos;s get you
          back to something good.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <ButtonLink href="/" size="lg">
            Back to home <ArrowRight className="h-4 w-4" />
          </ButtonLink>
          <ButtonLink href="/listings" variant="outline" size="lg">
            Browse listings
          </ButtonLink>
        </div>

        <div className="mt-12 w-full max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">Or try one of these</p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {SUGGESTED_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-4 py-3 text-left shadow-paper transition hover:-translate-y-0.5 hover:border-forest/30"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ink group-hover:text-forest-700">{link.label}</span>
                  <span className="mt-0.5 block truncate text-[12px] text-muted">{link.hint}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-forest-600 transition group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
