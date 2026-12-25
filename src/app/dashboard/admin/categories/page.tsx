import type { Metadata } from "next";
import { AdminCategories } from "@/components/dashboard/admin/AdminCategories";
import { DashboardPage } from "@/components/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "Categories",
  description: "Create, edit, hide or delete the categories buyers browse on Bechedaw.com.",
};

export default function AdminCategoriesPage() {
  return (
    <DashboardPage area="admin" allow={["admin"]}>
      <AdminCategories />
    </DashboardPage>
  );
}
