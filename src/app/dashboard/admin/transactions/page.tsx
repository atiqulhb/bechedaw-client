import type { Metadata } from "next";
import { AdminTransactions } from "@/components/dashboard/admin/AdminTransactions";
import { DashboardPage } from "@/components/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "Transactions",
  description: "Every payment record on Bechedaw with paid volume, refunds, pending and failed attempts.",
};

export default function AdminTransactionsPage() {
  return (
    <DashboardPage area="admin" allow={["admin"]}>
      <AdminTransactions />
    </DashboardPage>
  );
}
