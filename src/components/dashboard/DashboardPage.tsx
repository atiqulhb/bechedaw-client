"use client";

import { Suspense, type ReactNode } from "react";
import { DashboardShell, type DashboardArea } from "@/components/dashboard/DashboardShell";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { PageLoading } from "@/components/ui/Feedback";
import type { Role } from "@/lib/types";

/**
 * Shared dashboard frame: role gate + sidebar shell. Every dashboard page wraps
 * its content in this so access rules and navigation stay consistent.
 */
export function DashboardPage({
  area,
  allow,
  requireApprovedSeller = false,
  children,
}: {
  area: DashboardArea;
  allow: Role[];
  requireApprovedSeller?: boolean;
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<PageLoading label="Loading dashboard…" />}>
      <RoleGuard allow={allow} requireApprovedSeller={requireApprovedSeller}>
        <DashboardShell area={area}>{children}</DashboardShell>
      </RoleGuard>
    </Suspense>
  );
}
