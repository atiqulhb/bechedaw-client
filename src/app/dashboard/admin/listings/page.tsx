import type { Metadata } from "next";
import { AdminListings } from "@/components/dashboard/admin/AdminListings";
import { DashboardPage } from "@/components/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "Listing moderation",
  description: "Approve, reject, feature or remove Bechedaw listings before they reach buyers.",
};

export default function AdminListingsPage() {
  return (
    <DashboardPage area="admin" allow={["admin"]}>
      <AdminListings />
    </DashboardPage>
  );
}
