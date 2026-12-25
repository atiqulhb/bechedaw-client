import type { Metadata } from "next";
import { AdminUserDetail } from "@/components/dashboard/admin/AdminUserDetail";
import { DashboardPage } from "@/components/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "Account details",
  description: "Profile, order history, seller applications and moderation controls for a Bechedaw account.",
};

export default function AdminUserDetailPage() {
  return (
    <DashboardPage area="admin" allow={["admin"]}>
      <AdminUserDetail />
    </DashboardPage>
  );
}
