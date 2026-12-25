"use client";

import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShieldCheck,
  Store,
  Tag,
  UserCog,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Logo } from "@/components/brand/Logo";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { useAppSession, useWishlist } from "@/components/providers";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { api } from "@/lib/api";
import { cn, ROLE_LABELS } from "@/lib/format";
import { useOnClickOutside } from "@/lib/hooks";
import type { Category } from "@/lib/types";

const PRIMARY_LINKS = [
  { href: "/listings", label: "Browse Listings" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
] as const;

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/listings") {
    return pathname === "/listings" || pathname.startsWith("/listings/") || pathname.startsWith("/categories/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, signOut } = useAppSession();
  const { ids: wishlistIds } = useWishlist();

  const [categories, setCategories] = useState<Category[]>([]);
  const [catOpen, setCatOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const catRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useOnClickOutside([catRef], () => setCatOpen(false), catOpen);
  useOnClickOutside([userRef], () => setUserOpen(false), userOpen);

  useEffect(() => {
    let cancelled = false;
    api
      .get<Category[]>("/categories", { auth: false })
      .then((response) => {
        if (!cancelled) setCategories(response.data ?? []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setCatOpen(false);
    setUserOpen(false);
  }, [pathname]);

  const role = user?.role ?? "user";
  const dashboardHome =
    role === "admin"
      ? "/dashboard/admin"
      : role === "seller" && user?.sellerStatus === "approved"
        ? "/dashboard/seller"
        : "/dashboard/user";

  const accountLinks: Array<{ href: string; label: string; icon: typeof LayoutDashboard }> = [];
  if (user) {
    accountLinks.push({ href: dashboardHome, label: "Dashboard", icon: LayoutDashboard });
    if (role === "user" || role === "seller") {
      accountLinks.push({ href: "/dashboard/user/orders", label: "My orders", icon: Package });
      accountLinks.push({ href: "/dashboard/user/wishlist", label: "Wishlist", icon: Heart });
    }
    if (role === "seller" || (role === "user" && user.sellerStatus !== "approved")) {
      accountLinks.push({
        href: "/dashboard/user/become-seller",
        label: role === "seller" && user.sellerStatus === "approved" ? "Seller profile" : "Become a seller",
        icon: Store,
      });
    }
    if (role === "seller" && user.sellerStatus === "approved") {
      accountLinks.push({ href: "/dashboard/seller/listings", label: "My listings", icon: Tag });
      accountLinks.push({ href: "/dashboard/seller/sales", label: "Sales", icon: Package });
      accountLinks.push({ href: "/dashboard/seller/purchases", label: "My purchases", icon: Package });
    }
    if (role === "admin") {
      accountLinks.push({ href: "/dashboard/admin/listings", label: "Moderation queue", icon: ShieldCheck });
    }
    accountLinks.push({
      href: role === "seller" && user.sellerStatus === "approved" ? "/dashboard/seller/profile" : "/dashboard/user/profile",
      label: "Profile settings",
      icon: UserCog,
    });
  }

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const q = searchQuery.trim();
    setMobileOpen(false);
    router.push(q ? `/listings?q=${encodeURIComponent(q)}` : "/listings");
  };

  const handleSignOut = async () => {
    setUserOpen(false);
    setMobileOpen(false);
    await signOut();
    router.push("/");
  };

  const wishlistHref = user ? "/dashboard/user/wishlist" : "/login?next=/dashboard/user/wishlist";

  return (
    <header className="sticky top-0 z-50">
      {/* Announcement strip */}
      <div className="bg-forest text-ivory">
        <div className="container-page flex h-9 items-center justify-center gap-2 text-center text-[11.5px] font-medium tracking-wide sm:text-xs">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-marigold" aria-hidden="true" />
          <span className="truncate">Every seller is verified. Every listing is reviewed by a human.</span>
          <Link href="/about#how-it-works" className="hidden shrink-0 font-semibold text-marigold hover:underline md:inline">
            How it works →
          </Link>
        </div>
      </div>

      <div className="border-b border-line bg-ivory/92 backdrop-blur-md supports-[backdrop-filter]:bg-ivory/85">
        <div className="container-page flex h-[68px] items-center justify-between gap-3">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen((value) => !value)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              className="-ml-1 inline-flex h-10 w-10 items-center justify-center rounded-full text-forest transition hover:bg-sand lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <span className="lg:hidden">
              <Logo size="sm" />
            </span>
            <span className="hidden lg:inline-flex">
              <Logo size="md" />
            </span>
          </div>

          {/* Desktop navigation */}
          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            <div className="relative" ref={catRef}>
              <button
                type="button"
                onClick={() => setCatOpen((value) => !value)}
                aria-expanded={catOpen}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-semibold transition",
                  catOpen ? "bg-sand text-forest" : "text-ink/80 hover:bg-sand/70 hover:text-forest",
                )}
              >
                Categories
                <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", catOpen && "rotate-180")} />
              </button>
              {catOpen ? (
                <div className="absolute left-0 top-12 z-50 w-[520px] animate-pop rounded-2xl border border-line bg-paper p-3 shadow-lift">
                  <div className="grid grid-cols-2 gap-1">
                    {categories.length === 0
                      ? Array.from({ length: 6 }).map((_, index) => (
                          <div key={index} className="skeleton m-1 h-11" />
                        ))
                      : categories.map((category) => (
                          <Link
                            key={category._id}
                            href={`/categories/${category.slug}`}
                            className="flex items-center gap-3 rounded-xl px-3 py-2 transition hover:bg-ivory"
                          >
                            <span className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-sand">
                              {category.image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={category.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                              ) : null}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-ink">{category.name}</span>
                              <span className="block text-[11.5px] text-muted">
                                {category.listingCount ?? 0} live listing{(category.listingCount ?? 0) === 1 ? "" : "s"}
                              </span>
                            </span>
                          </Link>
                        ))}
                  </div>
                  <div className="mt-2 border-t border-line px-3 pt-3">
                    <Link href="/listings" className="text-[13px] font-bold text-forest hover:underline">
                      Browse everything →
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
            {PRIMARY_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "relative shrink-0 rounded-full px-3 py-2 text-[13.5px] font-semibold transition",
                  isActivePath(pathname, link.href)
                    ? "text-forest"
                    : "text-ink/80 hover:bg-sand/70 hover:text-forest",
                )}
              >
                {link.label}
                {isActivePath(pathname, link.href) ? (
                  <span className="absolute inset-x-3 -bottom-[1px] h-[2px] rounded-full bg-marigold" />
                ) : null}
              </Link>
            ))}
          </nav>

          {/* Desktop search bar */}
          <form
            onSubmit={handleSearch}
            role="search"
            className="hidden min-w-0 max-w-[260px] flex-1 items-center gap-2 rounded-full border border-line bg-paper px-3 py-1.5 shadow-[inset_0_1px_2px_rgba(29,27,22,0.04)] transition focus-within:border-forest-600 focus-within:ring-2 focus-within:ring-forest-600/20 xl:flex"
          >
            <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <label htmlFor="header-search" className="sr-only">
              Search listings
            </label>
            <input
              id="header-search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search products…"
              className="w-full min-w-0 bg-transparent text-[13px] text-ink placeholder:text-muted/65 focus:outline-none"
            />
          </form>

          {/* Right actions */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            <Link
              href={wishlistHref}
              aria-label="Wishlist"
              className="relative hidden h-10 w-10 items-center justify-center rounded-full text-forest transition hover:bg-sand sm:inline-flex"
            >
              <Heart className="h-[19px] w-[19px]" />
              {wishlistIds.length > 0 ? (
                <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-ivory bg-marigold px-1 text-[10px] font-bold leading-none text-ink">
                  {wishlistIds.length > 9 ? "9+" : wishlistIds.length}
                </span>
              ) : null}
            </Link>

            {isLoading ? (
              <div className="skeleton ml-1 h-10 w-10 rounded-full" />
            ) : user ? (
              <>
                <NotificationBell />
                <div className="relative" ref={userRef}>
                  <button
                    type="button"
                    onClick={() => setUserOpen((value) => !value)}
                    aria-expanded={userOpen}
                    aria-label="Account menu"
                    className="ml-0.5 inline-flex items-center gap-2 rounded-full border border-line bg-paper py-1 pl-1 pr-2 text-left transition hover:border-forest/40"
                  >
                    <Avatar name={user.name} src={user.image} size="sm" />
                    <span className="hidden max-w-[110px] truncate text-[13px] font-bold text-ink xl:block">
                      {user.name.split(" ")[0]}
                    </span>
                    <ChevronDown className="hidden h-3.5 w-3.5 text-muted sm:block" />
                  </button>
                  {userOpen ? (
                    <div className="absolute right-0 top-12 z-50 w-72 animate-pop overflow-hidden rounded-2xl border border-line bg-paper shadow-lift">
                      <div className="flex items-center gap-3 border-b border-line bg-ivory/60 px-4 py-3.5">
                        <Avatar name={user.name} src={user.image} size="md" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                          <p className="truncate text-xs text-muted">{user.email}</p>
                          <div className="mt-1.5">
                            <Badge tone={role === "admin" ? "chili" : role === "seller" ? "forest" : "sky"}>
                              {ROLE_LABELS[role]}
                              {role === "seller" && user.sellerStatus && user.sellerStatus !== "approved"
                                ? ` · ${user.sellerStatus}`
                                : ""}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <nav className="p-2">
                        {accountLinks.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink/85 transition hover:bg-ivory hover:text-forest"
                          >
                            <item.icon className="h-4 w-4 text-forest-600" />
                            {item.label}
                          </Link>
                        ))}
                      </nav>
                      <div className="border-t border-line p-2">
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-chili transition hover:bg-chili-100/60"
                        >
                          <LogOut className="h-4 w-4" /> Sign out
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </>
            ) : (
              <div className="ml-1 flex items-center gap-1.5">
                <Link
                  href="/login"
                  className="rounded-full px-3 py-2 text-sm font-semibold text-forest transition hover:bg-sand"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="hidden h-10 items-center justify-center rounded-full bg-forest px-4 text-sm font-semibold text-ivory shadow-paper transition hover:bg-forest-700 sm:inline-flex"
                >
                  Join Bechedaw
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen ? (
        <div
          id="mobile-menu"
          className="max-h-[calc(100vh-104px)] overflow-y-auto border-b border-line bg-paper shadow-lift lg:hidden"
        >
          <div className="container-page space-y-5 py-5">
            <form
              onSubmit={handleSearch}
              role="search"
              className="flex items-center gap-2 rounded-full border border-line bg-ivory px-3.5 py-2"
            >
              <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <label htmlFor="mobile-header-search" className="sr-only">
                Search listings
              </label>
              <input
                id="mobile-header-search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search products…"
                className="w-full min-w-0 bg-transparent text-sm text-ink placeholder:text-muted/65 focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded-full bg-forest px-3 py-1 text-xs font-semibold text-ivory"
              >
                Search
              </button>
            </form>

            <nav aria-label="Mobile" className="grid gap-1">
              {PRIMARY_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-3 py-2.5 text-[15px] font-semibold transition",
                    isActivePath(pathname, link.href) ? "bg-forest-50 text-forest" : "text-ink/85 hover:bg-ivory",
                  )}
                >
                  {link.label}
                  <span aria-hidden="true" className="text-muted">
                    →
                  </span>
                </Link>
              ))}
            </nav>

            <div>
              <p className="eyebrow mb-2.5">Shop by category</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((category) => (
                  <Link
                    key={category._id}
                    href={`/categories/${category.slug}`}
                    className="rounded-full border border-line bg-ivory px-3.5 py-1.5 text-[13px] font-semibold text-ink/80 transition hover:border-forest hover:text-forest"
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            </div>

            {user ? (
              <div className="space-y-1.5 border-t border-line pt-4">
                {accountLinks.slice(0, 6).map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink/85 hover:bg-ivory"
                  >
                    <item.icon className="h-4 w-4 text-forest-600" /> {item.label}
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-chili hover:bg-chili-100/60"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 border-t border-line pt-4">
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center justify-center rounded-full border border-forest/25 text-sm font-semibold text-forest"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center justify-center rounded-full bg-forest text-sm font-semibold text-ivory"
                >
                  Join Bechedaw
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
