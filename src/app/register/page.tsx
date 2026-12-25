import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterClient } from "@/components/auth/RegisterClient";
import { PageLoading } from "@/components/ui/Feedback";

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Join Bechedaw.com as a buyer or register as a seller to rehome good things. Free to join, verified sellers, protected payments.",
};

export default function RegisterPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading registration…" />}>
      <RegisterClient />
    </Suspense>
  );
}
