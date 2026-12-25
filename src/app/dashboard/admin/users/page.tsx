import type { Metadata } from "next";
import { AdminUsers } from "@/components/dashboard/admin/AdminUsers";
import { DashboardPage } from "@/components/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "Buyers",
  description: "Search buyer accounts, review their activity, ban bad actors and promote trusted buyers to sellers.",
};

export default function AdminUsersPage() {
  return (
    <DashboardPage area="admin" allow={["admin"]}>
      <AdminUsers />
    </DashboardPage>
  );
}
