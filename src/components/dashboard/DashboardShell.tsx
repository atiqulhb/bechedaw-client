"use client";

import {
  FolderTree,
  Heart,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Tag,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useAppSession } from "@/components/providers";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/format";
import type { Role } from "@/lib/types";

export type DashboardArea = "user" | "seller" | "admin";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  active: (pathname: string) => boolean;
}

const exact = (href: string) => (pathname: string) => pathname === href;
const section = (href: string, extra?: (pathname: string) => boolean) => (pathname: string) =>
  pathname === href || pathname.startsWith(`${href}/`) || Boolean(extra?.(pathname));

function navFor(area: DashboardArea, role: Role, sellerStatus: string | null | undefined): NavItem[] {
  if (area === "user") {
    const sellerLabel =
      role === "seller" && sellerStatus === "approved"
        ? "Seller profile"
        : role === "seller"
          ? "Seller application"
          : "Become a seller";
    return [
      { href: "/dashboard/user", label: "Overview", icon: LayoutDashboard, active: exact("/dashboard/user") },
      { href: "/dashboard/user/orders", label: "My orders", icon: Package, active: section("/dashboard/user/orders") },
      { href: "/dashboard/user/wishlist", label: "Wishlist", icon: Heart, active: section("/dashboard/user/wishlist") },
      { href: "/dashboard/user/reviews", label: "My reviews", icon: Star, active: section("/dashboard/user/reviews") },
      {
        href: "/dashboard/user/become-seller",
        label: sellerLabel,
        icon: Store,
        active: section("/dashboard/user/become-seller"),
      },
      {
        href: "/dashboard/user/profile",
        label: "Profile settings",
        icon: UserCog,
        active: section("/dashboard/user/profile"),
      },
    ];
  }

  if (area === "seller") {
    return [
      { href: "/dashboard/seller", label: "Overview", icon: LayoutDashboard, active: exact("/dashboard/seller") },
      {
        href: "/dashboard/seller/listings",
        label: "My listings",
        icon: Tag,
        active: section(
          "/dashboard/seller/listings",
          (pathname) =>
            pathname !== "/dashboard/seller/listings/create" && !/\/listings\/[^/]+\/edit$/.test(pathname),
        ),
      },
      {
        href: "/dashboard/seller/listings/create",
        label: "Create listing",
        icon: Plus,
        active: section("/dashboard/seller/listings/create"),
      },
      { href: "/dashboard/seller/sales", label: "Sales", icon: Package, active: section("/dashboard/seller/sales") },
      {
        href: "/dashboard/seller/purchases",
        label: "My purchases",
        icon: ShoppingBag,
        active: section("/dashboard/seller/purchases"),
      },
      {
        href: "/dashboard/seller/profile",
        label: "Seller profile",
        icon: UserCog,
        active: section("/dashboard/seller/profile"),
      },
    ];
  }

  return [
    { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard, active: exact("/dashboard/admin") },
    { href: "/dashboard/admin/listings", label: "Moderation", icon: ListChecks, active: section("/dashboard/admin/listings") },
    {
      href: "/dashboard/admin/seller-applications",
      label: "Seller applications",
      icon: ShieldCheck,
      active: section("/dashboard/admin/seller-applications"),
    },
    { href: "/dashboard/admin/sellers", label: "Sellers", icon: Store, active: section("/dashboard/admin/sellers") },
    { href: "/dashboard/admin/users", label: "Users", icon: Users, active: section("/dashboard/admin/users") },
    { href: "/dashboard/admin/orders", label: "Orders", icon: Package, active: section("/dashboard/admin/orders") },
    {
      href: "/dashboard/admin/transactions",
      label: "Transactions",
      icon: ReceiptText,
      active: section("/dashboard/admin/transactions"),
    },
    { href: "/dashboard/admin/categories", label: "Categories", icon: FolderTree, active: section("/dashboard/admin/categories") },
    { href: "/dashboard/admin/reviews", label: "Reviews", icon: MessageSquare, active: section("/dashboard/admin/reviews") },
  ];
}

const AREA_COPY: Record<DashboardArea, { kicker: string; title: string; blurb: string }> = {
  user: {
    kicker: "Your account",
    title: "Buyer dashboard",
    blurb: "Track orders, manage your wishlist and leave reviews for sellers.",
  },
  seller: {
    kicker: "Seller studio",
    title: "Seller dashboard",
    blurb: "Create listings, follow moderation and fulfil your sales.",
  },
  admin: {
    kicker: "Admin console",
    title: "Admin dashboard",
    blurb: "Moderate listings, verify sellers and keep the marketplace healthy.",
  },
};

export function DashboardShell({ area, children }: { area: DashboardArea; children: ReactNode }) {
  const { user, signOut } = useAppSession();
  const pathname = usePathname();
  const router = useRouter();

  const role = (user?.role ?? "user") as Role;
  const items = navFor(area, role, user?.sellerStatus);
  const copy = AREA_COPY[area];
  const firstName = (user?.name ?? "there").split(" ")[0];
  const sellerBadge =
    role === "seller" && user?.sellerStatus && user.sellerStatus !== "approved" ? ` · ${user.sellerStatus}` : "";

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
  };

  return (
    <div className="bg-ivory">
      <div className="border-b border-line bg-paper/70">
        <div className="container-page flex flex-col gap-4 py-7 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow">{copy.kicker}</p>
            <h1 className="mt-1 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
              {copy.title}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">{copy.blurb}</p>
          </div>
          <div className="flex items-center gap-2.5">
            <Avatar name={user?.name ?? firstName} src={user?.image} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">Welcome back, {firstName}</p>
              <p className="truncate text-xs capitalize text-muted">
                {role === "admin" ? "Administrator" : role === "seller" ? `Seller${sellerBadge}` : "Buyer account"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="container-page py-7 lg:py-9">
        <div className="grid gap-6 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-8">
          <aside>
            <div className="lg:sticky lg:top-[124px]">
              <nav
                aria-label={`${copy.title} navigation`}
                className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:rounded-2xl lg:border lg:border-line lg:bg-paper lg:p-2.5 lg:shadow-paper"
              >
                {items.map((item) => {
                  const active = item.active(pathname);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-2.5 rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition lg:rounded-xl lg:px-3 lg:py-2.5",
                        active
                          ? "bg-forest text-ivory shadow-paper"
                          : "border border-line bg-paper text-ink/75 hover:border-forest/30 hover:text-forest lg:border-transparent lg:bg-transparent",
                      )}
                    >
                      <item.icon className={cn("h-4 w-4", active ? "text-marigold" : "text-forest-600")} />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-4 hidden rounded-2xl border border-line bg-paper p-3.5 lg:block">
                <Link
                  href="/"
                  className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-[13px] font-semibold text-ink/75 transition hover:bg-ivory hover:text-forest"
                >
                  <Store className="h-4 w-4 text-forest-600" /> Back to marketplace
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="mt-0.5 flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-[13px] font-semibold text-chili transition hover:bg-chili-100/60"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
                <p className="mt-2 border-t border-line px-2 pt-2.5 text-[11px] leading-relaxed text-muted">
                  {role === "admin"
                    ? "Admin actions are logged against your account."
                    : "Signed in securely with BetterAuth."}
                </p>
              </div>
            </div>
          </aside>

          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
}
