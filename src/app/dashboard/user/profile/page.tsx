import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { ProfileEditor } from "@/components/dashboard/ProfileEditor";

export const metadata: Metadata = {
  title: "Profile settings",
  description: "Update your display name, profile photo, phone number and delivery address.",
};

export default function UserProfilePage() {
  return (
    <DashboardPage area="user" allow={["user", "seller", "admin"]}>
      <ProfileEditor mode="user" />
    </DashboardPage>
  );
}
