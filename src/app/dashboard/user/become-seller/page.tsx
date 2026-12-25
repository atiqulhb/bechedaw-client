import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { SellerApplicationForm } from "@/components/dashboard/user/SellerApplicationForm";

export const metadata: Metadata = {
  title: "Become a seller",
  description: "Apply to become a verified Bechedaw seller and track your application status.",
};

export default function BecomeSellerDashboardPage() {
  return (
    <DashboardPage area="user" allow={["user", "seller"]}>
      <SellerApplicationForm />
    </DashboardPage>
  );
}
