import type { Metadata } from "next";
import { AdminSellerDetail } from "@/components/dashboard/admin/AdminSellerDetail";
import { DashboardPage } from "@/components/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "Seller profile",
  description: "Seller verification details, catalogue, sales history and account controls.",
};

export default function AdminSellerDetailPage() {
  return (
    <DashboardPage area="admin" allow={["admin"]}>
      <AdminSellerDetail />
    </DashboardPage>
  );
}
