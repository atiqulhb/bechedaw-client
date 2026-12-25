import type { Metadata } from "next";
import { AdminSellerApplications } from "@/components/dashboard/admin/AdminSellerApplications";
import { DashboardPage } from "@/components/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "Seller applications",
  description: "Verify seller applications and NID documents, then approve or reject with a clear reason.",
};

export default function AdminSellerApplicationsPage() {
  return (
    <DashboardPage area="admin" allow={["admin"]}>
      <AdminSellerApplications />
    </DashboardPage>
  );
}
