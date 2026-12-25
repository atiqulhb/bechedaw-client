"use client";

import {
  ArrowRight,
  BadgeCheck,
  CircleCheck,
  CreditCard,
  MapPin,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  UserPlus,
} from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ListingCard, ListingGridSkeleton } from "@/components/listings/ListingCard";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Feedback";
import { PriceTag } from "@/components/ui/PriceTag";
import { Stars } from "@/components/ui/Stars";
import { api } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import type { Category, Listing, Testimonial } from "@/lib/types";

function unsplash(id: string, w = 800) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;
}

const HERO = {
  sofa: unsplash("1555041469-a586c61ea9bc", 900),
  camera: unsplash("1516035069371-29a1b244cc32", 600),
  bicycle: unsplash("1485965120184-e220f721d03e", 400),
};

const POPULAR_SEARCHES = ["iPhone", "Sofa", "Bicycle", "Books", "Headphones"];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Create your account",
    text: "Sign up in seconds as a Buyer or apply as a Seller with your business details and NID.",
    icon: UserPlus,
  },
  {
    step: "02",
    title: "List or browse listings",
    text: "Discover human-reviewed finds by category, budget and area — or submit your own item for approval.",
    icon: Search,
  },
  {
    step: "03",
    title: "Complete a secure transaction",
    text: "Tap Buy Now to reserve the item for 20 minutes and pay safely through Stripe Checkout.",
    icon: CreditCard,
  },
  {
    step: "04",
    title: "Receive and leave a review",
    text: "Confirm delivery once your item arrives and share an honest rating to build community trust.",
    icon: PackageCheck,
  },
] as const;

const WHY_CHOOSE_ITEMS = [
  {
    title: "Verified Sellers",
    text: "Every seller submits identity and business details reviewed by an admin before listing.",
    icon: BadgeCheck,
    tone: "forest",
  },
  {
    title: "Moderated Listings",
    text: "Every new and edited product is manually checked before going live on the marketplace.",
    icon: ShieldCheck,
    tone: "marigold",
  },
  {
    title: "Secure Payments",
    text: "Server-verified Stripe checkout keeps every order protected and prevents duplicate charges.",
    icon: CreditCard,
    tone: "sky",
  },
  {
    title: "Community Reviews",
    text: "Only buyers with delivered orders can leave ratings — real feedback, one review per order.",
    icon: Star,
    tone: "forest",
  },
  {
    title: "AI Shopping Assistant",
    text: "Ask the Bechedaw Assistant what you need and get grounded matches from live inventory.",
    icon: Sparkles,
    tone: "marigold",
  },
] as const;

export function HomeClient() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [featured, setFeatured] = useState<Listing[] | null>(null);
  const [featuredError, setFeaturedError] = useState(false);
  const [fresh, setFresh] = useState<Listing[] | null>(null);
  const [freshError, setFreshError] = useState(false);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<Category[]>("/categories", { auth: false })
      .then((response) => {
        if (!cancelled) setCategories(Array.isArray(response.data) ? response.data : []);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });

    api
      .get<Listing[]>("/listings/featured?limit=8", { auth: false })
      .then((response) => {
        if (!cancelled) setFeatured(Array.isArray(response.data) ? response.data : []);
      })
      .catch(() => {
        if (!cancelled) {
          setFeatured([]);
          setFeaturedError(true);
        }
      });

    api
      .get<{ items: Listing[] }>("/listings?sort=newest&limit=8", { auth: false })
      .then((response) => {
        if (!cancelled) setFresh(Array.isArray(response.data?.items) ? response.data.items : []);
      })
      .catch(() => {
        if (!cancelled) {
          setFresh([]);
          setFreshError(true);
        }
      });

    api
      .get<Testimonial[]>("/testimonials", { auth: false })
      .then((response) => {
        if (!cancelled) setTestimonials(Array.isArray(response.data) ? response.data : []);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? `/listings?q=${encodeURIComponent(q)}` : "/listings");
  };

  return (
    <>
      {/* ------------------------------- Hero ------------------------------- */}
      <section className="paper-grain relative overflow-hidden border-b border-line/70">
        <div className="container-page relative grid items-center gap-12 pb-16 pt-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-24 lg:pt-16">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10"
          >
            <span className="stamp border-forest/25 bg-paper/80 text-forest">
              <ShieldCheck className="h-3.5 w-3.5 text-marigold-600" />
              Verified sellers · Human-reviewed listings
            </span>

            <h1 className="mt-5 font-display text-[42px] font-medium leading-[1.03] tracking-[-0.03em] text-ink sm:text-6xl lg:text-[66px]">
              Good things deserve a{" "}
              <span className="relative inline-block italic text-forest-700">
                second home
                <svg
                  aria-hidden="true"
                  viewBox="0 0 320 14"
                  preserveAspectRatio="none"
                  className="absolute -bottom-2 left-0 h-3 w-full text-marigold"
                >
                  <path
                    d="M4 9.5C58 3.5 152 2 316 7.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              .
            </h1>

            <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-ink/75 sm:text-[17px]">
              Bechedaw.com is your neighbourhood marketplace for pre-loved electronics, furniture, books and more.
              Every seller is verified, every listing is checked by a person, and every payment is protected.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/become-seller" size="lg">
                Start Selling <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/listings" variant="outline" size="lg">
                Explore Listings
              </ButtonLink>
            </div>

            <form
              onSubmit={handleSearch}
              role="search"
              className="mt-6 flex flex-col gap-2 rounded-2xl border border-line bg-paper p-2 shadow-card sm:flex-row sm:items-center sm:rounded-full"
            >
              <label htmlFor="hero-search" className="sr-only">
                Search listings
              </label>
              <div className="flex flex-1 items-center gap-2.5 pl-3">
                <Search className="h-[18px] w-[18px] shrink-0 text-forest-600" aria-hidden="true" />
                <input
                  id="hero-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="What are you hunting for? Try “sofa” or “iPhone”"
                  className="h-11 w-full bg-transparent text-[15px] text-ink placeholder:text-muted/65 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-ivory shadow-paper transition hover:bg-forest-700"
              >
                Search listings <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px]">
              <span className="font-semibold text-muted">Popular:</span>
              {POPULAR_SEARCHES.map((term) => (
                <Link
                  key={term}
                  href={`/listings?q=${encodeURIComponent(term)}`}
                  className="rounded-full border border-line bg-paper/70 px-3 py-1 font-semibold text-ink/75 transition hover:border-forest/40 hover:text-forest"
                >
                  {term}
                </Link>
              ))}
            </div>

            <dl className="mt-9 grid max-w-lg grid-cols-3 gap-4 border-t border-line/80 pt-6">
              {[
                { k: "Every seller", v: "ID-verified", icon: BadgeCheck },
                { k: "Every listing", v: "Reviewed", icon: ShieldCheck },
                { k: "Every payment", v: "Stripe-protected", icon: CreditCard },
              ].map((item) => (
                <div key={item.k}>
                  <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                    <item.icon className="h-3.5 w-3.5 text-marigold-600" /> {item.k}
                  </dt>
                  <dd className="mt-1 font-display text-lg font-medium text-ink">{item.v}</dd>
                </div>
              ))}
            </dl>
          </motion.div>

          {/* Hero collage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto h-[400px] w-full max-w-[500px] sm:h-[480px] lg:h-[540px] lg:max-w-none"
          >
            <div
              aria-hidden="true"
              className="absolute right-6 top-2 h-[88%] w-[68%] rotate-3 rounded-t-full rounded-b-[2.5rem] bg-marigold-100"
            />
            <div
              aria-hidden="true"
              className="paper-dots absolute -left-2 bottom-6 h-40 w-40 rounded-full opacity-70"
            />

            {/* Main arch image */}
            <div className="absolute right-0 top-0 h-[80%] w-[64%] overflow-hidden rounded-t-full rounded-b-[2rem] border-[6px] border-paper bg-sand shadow-lift sm:h-[84%]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={HERO.sofa}
                alt="A warm mustard sofa in a sunlit living room"
                className="h-full w-full object-cover"
                fetchPriority="high"
              />
            </div>

            {/* Small arch image */}
            <div className="arch-sm absolute bottom-0 left-0 h-[40%] w-[42%] overflow-hidden border-[6px] border-paper bg-sand shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={HERO.camera}
                alt="A vintage film camera on a wooden table"
                className="h-full w-full object-cover"
              />
            </div>

            {/* Round accent image */}
            <div className="absolute left-[34%] top-1 h-24 w-24 overflow-hidden rounded-full border-[5px] border-paper shadow-card sm:h-32 sm:w-32">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={HERO.bicycle} alt="A bicycle leaning against a wall" className="h-full w-full object-cover" />
            </div>

            {/* Floating price tag */}
            <div className="absolute left-[2%] top-[42%] z-10 -rotate-6 animate-float sm:left-[6%]">
              <div className="rounded-2xl border border-line bg-paper px-3.5 py-3 shadow-lift">
                <PriceTag price={24500} size="md" tone="marigold" />
                <p className="mt-1.5 max-w-[130px] truncate text-[11.5px] font-bold text-ink">Mustard 3-seater sofa</p>
                <p className="flex items-center gap-1 text-[11px] text-muted">
                  <MapPin className="h-3 w-3" /> Banani, Dhaka
                </p>
              </div>
            </div>

            {/* Verified seller stamp */}
            <div className="absolute bottom-[8%] right-[-2%] z-10 rotate-2 sm:right-[2%]">
              <div className="flex items-center gap-2.5 rounded-2xl border border-forest-600/40 bg-forest px-3.5 py-3 text-ivory shadow-lift">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-marigold text-ink">
                  <BadgeCheck className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-marigold">
                    Verified seller
                  </span>
                  <span className="block text-[13px] font-bold leading-tight">Rafi&apos;s Electronics</span>
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ----------------------------- Categories ---------------------------- */}
      <section className="container-page pt-14 sm:pt-16" aria-labelledby="categories-heading">
        <SectionHeading
          eyebrow="Browse by category"
          title="Find your corner of the market"
          description="From pocket-sized gadgets to statement furniture — start with what you need."
          href="/listings"
          linkLabel="View all listings"
          id="categories-heading"
        />
        {categories === null ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-paper p-4">
                <div className="skeleton arch-sm h-24 w-20 rounded-b-2xl" />
                <div className="skeleton h-4 w-20" />
                <div className="skeleton h-3 w-14" />
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            title="Categories are on their way"
            description="The marketplace is being set up. Please check back in a moment."
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
            {categories.map((category) => (
              <Link
                key={category._id}
                href={`/categories/${category.slug}`}
                className="group flex flex-col items-center rounded-2xl border border-transparent px-3 pb-4 pt-4 text-center transition hover:border-line hover:bg-paper hover:shadow-paper"
              >
                <span className="arch-sm h-24 w-20 overflow-hidden border border-line bg-sand shadow-sm">
                  {category.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={category.image}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : null}
                </span>
                <span className="mt-3 font-display text-[17px] font-semibold leading-tight text-ink transition group-hover:text-forest-700">
                  {category.name}
                </span>
                <span className="mt-1 text-[11.5px] font-semibold text-muted">
                  {category.listingCount ?? 0} live listing{(category.listingCount ?? 0) === 1 ? "" : "s"}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ------------------------------ Featured ----------------------------- */}
      {(featured === null || featured.length > 0) && !featuredError ? (
        <section className="container-page pt-16 sm:pt-20" aria-labelledby="featured-heading">
          <SectionHeading
            eyebrow="Featured this week"
            title="Handpicked finds worth a look"
            description="A rotating shelf of standout listings chosen by our team. When they're gone, they're gone."
            href="/listings?sort=popular"
            linkLabel="See what's trending"
            id="featured-heading"
          />
          {featured === null ? (
            <ListingGridSkeleton count={4} className="lg:grid-cols-4" />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.slice(0, 8).map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* ---------------------------- How it works --------------------------- */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="container-page pt-16 sm:pt-20"
        aria-labelledby="how-heading"
      >
        <div className="relative overflow-hidden rounded-[2rem] border border-line bg-sand/60 px-5 py-10 sm:px-10 sm:py-12">
          <div aria-hidden="true" className="paper-dots absolute inset-0 opacity-40" />
          <div className="relative">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="eyebrow">How Bechedaw.com works</p>
                <h2 id="how-heading" className="mt-2 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
                  From sign-up to doorstep review in four calm steps.
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-ink/70">
                  No haggling in random inboxes, no sketchy advance payments. Bechedaw keeps both sides of every sale
                  protected from first click to honest review.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <ButtonLink href="/listings" size="md">
                  Start browsing <ArrowRight className="h-4 w-4" />
                </ButtonLink>
                <ButtonLink href="/about#how-it-works" variant="outline" size="md">
                  Read the full guide
                </ButtonLink>
              </div>
            </div>

            <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS_STEPS.map((step, index) => {
                const Icon = step.icon;
                return (
                  <motion.li
                    key={step.step}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: index * 0.08 }}
                    whileHover={{ y: -4 }}
                    className="relative flex flex-col rounded-2xl border border-line bg-paper p-5 shadow-paper transition-shadow hover:shadow-card"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-display text-3xl font-light italic text-marigold-600">{step.step}</span>
                    </div>
                    <h3 className="mt-4 font-display text-xl font-medium leading-snug text-ink">{step.title}</h3>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{step.text}</p>
                  </motion.li>
                );
              })}
            </ol>
          </div>
        </div>
      </motion.section>

      {/* ------------------------- Why Choose Bechedaw ------------------------ */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="container-page pt-16 sm:pt-20"
        aria-labelledby="why-heading"
      >
        <SectionHeading
          eyebrow="Why choose Bechedaw.com"
          title="Built for trust, not guesswork."
          description="Every piece of the marketplace is designed to replace unverified social media groups with calm, transparent buying and selling."
          id="why-heading"
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {WHY_CHOOSE_ITEMS.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: index * 0.06 }}
                whileHover={{ y: -3 }}
                className="card flex h-full flex-col p-5 transition-shadow hover:shadow-card"
              >
                <span
                  className={
                    item.tone === "marigold"
                      ? "flex h-11 w-11 items-center justify-center rounded-xl bg-marigold-100 text-[#7a5205]"
                      : item.tone === "sky"
                        ? "flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky"
                        : "flex h-11 w-11 items-center justify-center rounded-xl bg-forest-50 text-forest-700"
                  }
                >
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold leading-snug text-ink">{item.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{item.text}</p>
              </motion.div>
            );
          })}
        </div>
      </motion.section>

      {/* ---------------------------- Fresh listings ------------------------- */}
      <section className="container-page pt-16 sm:pt-20" aria-labelledby="fresh-heading">
        <SectionHeading
          eyebrow="Just listed"
          title="Fresh on Bechedaw"
          description="The newest approved listings from verified sellers across the country."
          href="/listings"
          linkLabel="Browse everything"
          id="fresh-heading"
        />
        {fresh === null ? (
          <ListingGridSkeleton count={8} />
        ) : freshError ? (
          <EmptyState
            title="We couldn't load the newest listings"
            description="The marketplace server may be waking up. Please refresh in a moment or head to the browse page."
            action={<ButtonLink href="/listings">Open browse page</ButtonLink>}
          />
        ) : fresh.length === 0 ? (
          <EmptyState
            icon={<Store className="h-7 w-7" />}
            title="Nothing is listed yet"
            description="Be the first to put something good up for sale. It only takes a few minutes once your seller account is approved."
            action={<ButtonLink href="/become-seller">Become a seller</ButtonLink>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {fresh.slice(0, 8).map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>

      {/* ---------------------------- Testimonials --------------------------- */}
      {testimonials.length > 0 ? (
        <section className="container-page pt-16 sm:pt-20" aria-labelledby="reviews-heading">
          <div className="relative overflow-hidden rounded-[2rem] bg-forest px-5 py-11 text-ivory sm:px-10 sm:py-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.08]"
              style={{
                backgroundImage: "radial-gradient(#f7f1e5 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            />
            <div className="relative flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-marigold">Word on the street</p>
                <h2 id="reviews-heading" className="mt-2 max-w-xl font-display text-3xl font-medium tracking-tight text-ivory sm:text-4xl">
                  Buyers who found their thing.
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-ivory/70">
                Real reviews left by buyers after a delivered order. No edits, no do-overs — just honest feedback.
              </p>
            </div>

            <div className="relative mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.slice(0, 3).map((testimonial) => (
                <figure key={testimonial.id} className="flex h-full flex-col rounded-2xl border border-ivory/12 bg-ivory/[0.06] p-5 backdrop-blur-sm">
                  <Stars rating={testimonial.rating} size="md" />
                  <blockquote className="mt-3 flex-1 text-[14.5px] leading-relaxed text-ivory/90">
                    “{testimonial.comment}”
                  </blockquote>
                  <figcaption className="mt-5 flex items-center gap-3 border-t border-ivory/10 pt-4">
                    <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-ivory/20 bg-ivory/10 text-xs font-bold text-marigold">
                      {testimonial.reviewer.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={testimonial.reviewer.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        testimonial.reviewer.name.slice(0, 1).toUpperCase()
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-ivory">{testimonial.reviewer.name}</span>
                      <span className="block truncate text-[12px] text-ivory/60">
                        Bought “{testimonial.listingTitle}” · {testimonial.reviewer.location}
                      </span>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ----------------------------- Seller CTA ---------------------------- */}
      <section className="container-page pt-16 sm:pt-20" aria-labelledby="seller-cta-heading">
        <div className="relative grid items-center gap-8 overflow-hidden rounded-[2rem] border border-marigold/35 bg-marigold-100 px-6 py-10 sm:px-10 sm:py-12 lg:grid-cols-[1.35fr_1fr]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border-[28px] border-marigold/25"
          />
          <div className="relative">
            <span className="stamp border-forest/25 bg-paper/70 text-forest">
              <Sparkles className="h-3.5 w-3.5 text-marigold-600" /> For sellers
            </span>
            <h2 id="seller-cta-heading" className="mt-4 font-display text-3xl font-medium leading-tight tracking-tight text-ink sm:text-[40px]">
              Got good things gathering dust? Give them a second story.
            </h2>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink/75">
              Join as a verified seller, list what you no longer need, and get paid securely through Stripe when it
              sells. We handle the trust — you handle the handover.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <ButtonLink href="/become-seller" size="lg">
                Become a seller <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/register?type=seller" variant="outline" size="lg" className="border-forest/30 bg-paper/60">
                Create a seller account
              </ButtonLink>
            </div>
          </div>

          <ul className="relative space-y-3">
            {[
              "Free to apply — an admin verifies your NID and business details",
              "Every listing gets a human review, so buyers trust what they see",
              "Paid orders arrive with the buyer's delivery details, ready to ship",
              "Build a public reputation with reviews on every delivered order",
            ].map((point) => (
              <li key={point} className="flex items-start gap-3 rounded-2xl border border-marigold/30 bg-paper/80 px-4 py-3 text-[13.5px] font-semibold leading-snug text-ink/85">
                <CircleCheck className="mt-0.5 h-[18px] w-[18px] shrink-0 text-forest-600" />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  href,
  linkLabel,
  id,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  id?: string;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <p className="eyebrow flex items-center gap-2">
          <Star className="h-3.5 w-3.5 fill-marigold text-marigold" aria-hidden="true" /> {eyebrow}
        </p>
        <h2 id={id} className="mt-2 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          {title}
        </h2>
        {description ? <p className="mt-2 text-[15px] leading-relaxed text-muted">{description}</p> : null}
      </div>
      {href && linkLabel ? (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-forest/20 px-4 py-2 text-[13px] font-bold text-forest transition hover:border-forest hover:bg-forest-50 sm:self-auto"
        >
          {linkLabel} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      ) : null}
    </div>
  );
}

/** Exported for reuse in the browse page empty state counts. */
export function formatListingCount(total: number): string {
  return `${formatNumber(total)} listing${total === 1 ? "" : "s"}`;
}
