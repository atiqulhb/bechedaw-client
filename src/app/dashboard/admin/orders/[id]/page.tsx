import type { Metadata } from "next";
import { AdminOrderDetail } from "@/components/dashboard/admin/AdminOrderDetail";
import { DashboardPage } from "@/components/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "Order details",
  description: "Inspect payment attempts, delivery details and admin actions for a Bechedaw order.",
};

export default function AdminOrderDetailPage() {
  return (
    <DashboardPage area="admin" allow={["admin"]}>
      <AdminOrderDetail />
    </DashboardPage>
  );
}
