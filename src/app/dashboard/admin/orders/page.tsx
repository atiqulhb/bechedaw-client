import type { Metadata } from "next";
import { AdminOrders } from "@/components/dashboard/admin/AdminOrders";
import { DashboardPage } from "@/components/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "Orders",
  description: "Monitor every Bechedaw order, cancel unpaid checkouts and issue refunds when needed.",
};

export default function AdminOrdersPage() {
  return (
    <DashboardPage area="admin" allow={["admin"]}>
      <AdminOrders />
    </DashboardPage>
  );
}
