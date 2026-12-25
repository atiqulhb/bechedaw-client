import type { Metadata } from "next";
import { AdminOverview } from "@/components/dashboard/admin/AdminOverview";
import { DashboardPage } from "@/components/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "Admin dashboard",
  description: "Moderate listings, verify sellers, manage orders and keep the Bechedaw marketplace healthy.",
};

export default function AdminDashboardPage() {
  return (
    <DashboardPage area="admin" allow={["admin"]}>
      <AdminOverview />
    </DashboardPage>
  );
}
