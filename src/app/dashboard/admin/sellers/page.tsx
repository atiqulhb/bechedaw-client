import type { Metadata } from "next";
import { AdminSellers } from "@/components/dashboard/admin/AdminSellers";
import { DashboardPage } from "@/components/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "Sellers",
  description: "Review seller accounts, their catalogue and sales, and suspend or reinstate sellers.",
};

export default function AdminSellersPage() {
  return (
    <DashboardPage area="admin" allow={["admin"]}>
      <AdminSellers />
    </DashboardPage>
  );
}
