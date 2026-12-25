"use client";

import { jwtClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/**
 * Browser-side BetterAuth client. Requests go to this app's own /api/auth/*
 * route (same origin), so the session cookie is handled automatically.
 */
export const authClient = createAuthClient({
  plugins: [jwtClient()],
});

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: "admin" | "user" | "seller";
  sellerStatus?: "pending" | "approved" | "rejected" | null;
  phone?: string;
  address?: string;
  businessName?: string;
  businessDescription?: string;
  isBanned?: boolean;
  createdAt?: string | Date;
};

export type SessionShape = {
  user: SessionUser;
  session: {
    id: string;
    token: string;
    expiresAt: string | Date;
    userId: string;
  };
} | null;
