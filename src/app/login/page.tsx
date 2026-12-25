import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginClient } from "@/components/auth/LoginClient";
import { PageLoading } from "@/components/ui/Feedback";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Bechedaw.com account to track orders, manage listings or run the marketplace.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading sign in…" />}>
      <LoginClient />
    </Suspense>
  );
}
