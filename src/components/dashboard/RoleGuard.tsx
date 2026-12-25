"use client";

import { ShieldX } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAppSession } from "@/components/providers";
import { PageLoading } from "@/components/ui/Feedback";
import type { Role } from "@/lib/types";

interface RoleGuardProps {
  /** Roles allowed to render the wrapped pages. */
  allow: Role[];
  /** When true the signed-in user must also be an approved seller. */
  requireApprovedSeller?: boolean;
  children: ReactNode;
}

function dashboardHomeFor(role: Role | undefined, sellerStatus: string | null | undefined): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller" && sellerStatus === "approved") return "/dashboard/seller";
  return "/dashboard/user";
}

/**
 * Client-side gate for dashboard areas. The Express API enforces the same rules
 * on every request (JWT + fresh role lookup); this keeps the UI honest by
 * sending guests to sign-in and the wrong role to the Unauthorized page.
 */
export function RoleGuard({ allow, requireApprovedSeller = false, children }: RoleGuardProps) {
  const { user, isLoading, signOut } = useAppSession();
  const router = useRouter();
  const pathname = usePathname();

  const allowKey = allow.join(",");
  const role = (user?.role ?? "user") as Role;
  const roleAllowed = Boolean(user) && !user?.isBanned && allowKey.split(",").includes(role);
  const sellerOk = !requireApprovedSeller || (role === "seller" && user?.sellerStatus === "approved");
  const canRender = roleAllowed && sellerOk;

  useEffect(() => {
    if (isLoading || canRender) return;

    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (user.isBanned) return;

    const sellingArea = requireApprovedSeller || (allowKey === "seller" && role === "seller");
    if (sellingArea && role === "seller" && user.sellerStatus !== "approved") {
      router.replace("/dashboard/user/become-seller");
      return;
    }
    if (!roleAllowed) {
      const home = dashboardHomeFor(role, user.sellerStatus);
      if (pathname === home) return;
      router.replace(`/unauthorized?from=${encodeURIComponent(pathname)}&home=${encodeURIComponent(home)}`);
    }
  }, [isLoading, canRender, user, role, roleAllowed, requireApprovedSeller, allowKey, pathname, router]);

  if (isLoading) return <PageLoading label="Checking your access…" />;

  if (user?.isBanned) {
    return (
      <section className="container-page flex min-h-[60vh] items-center justify-center py-16">
        <div className="card w-full max-w-lg p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-chili-100 text-chili">
            <ShieldX className="h-7 w-7" />
          </div>
          <h1 className="font-display text-3xl font-medium text-ink">Account suspended</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
            An admin has suspended your Bechedaw account. You cannot place orders, sell items or use dashboard
            features while suspended. If you believe this is a mistake, please contact support.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                void signOut();
                router.push("/");
              }}
              className="inline-flex h-11 items-center justify-center rounded-full bg-forest px-5 text-sm font-semibold text-ivory transition hover:bg-forest-700"
            >
              Sign out
            </button>
            <a
              href="/contact"
              className="inline-flex h-11 items-center justify-center rounded-full border border-forest/20 px-5 text-sm font-semibold text-forest transition hover:bg-forest-50"
            >
              Contact support
            </a>
          </div>
        </div>
      </section>
    );
  }

  if (!canRender) {
    return <PageLoading label={user ? "Redirecting…" : "Please sign in to continue…"} />;
  }

  return <>{children}</>;
}
