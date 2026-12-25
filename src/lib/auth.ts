import "server-only";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { z } from "zod";

/**
 * BetterAuth runs inside this Next.js app at /api/auth/*.
 * It shares the MongoDB database with the Express API. The JWT plugin exposes
 * /api/auth/jwks and /api/auth/token so Express can verify access tokens
 * without sharing a session store.
 */
function createAuth() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is not configured. Add it to the Next.js environment.");
  }
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) {
    throw new Error("BETTER_AUTH_SECRET is not configured. Add it to the Next.js environment.");
  }

  const baseURL = (process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/+$/,
    "",
  );

  const client = new MongoClient(mongoUri);
  const db = client.db();

  return betterAuth({
    baseURL,
    secret,
    database: mongodbAdapter(db, {
      client,
      // Works on standalone MongoDB as well as Atlas replica sets.
      transaction: false,
    }),
    trustedOrigins: [baseURL],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      autoSignIn: true,
    },
    user: {
      modelName: "users",
      additionalFields: {
        // The only client-selectable role is "user" or "seller".
        role: {
          type: "string",
          required: false,
          defaultValue: "user",
          input: true,
          validator: { input: z.enum(["user", "seller"]).optional() },
        },
        // The remaining fields are owned by the Express server / admin actions.
        sellerStatus: { type: "string", required: false, input: false },
        phone: { type: "string", required: false, input: false },
        address: { type: "string", required: false, input: false },
        businessName: { type: "string", required: false, input: false },
        businessDescription: { type: "string", required: false, input: false },
        isBanned: { type: "boolean", required: false, input: false },
        wishlist: { type: "string[]", required: false, input: false },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const requestedRole = (user as { role?: unknown }).role === "seller" ? "seller" : "user";
            return {
              data: {
                ...user,
                role: requestedRole,
                sellerStatus: requestedRole === "seller" ? "pending" : null,
                isBanned: false,
                wishlist: [],
                phone: "",
                address: "",
                businessName: "",
                businessDescription: "",
              } as typeof user,
            };
          },
        },
      },
    },
    plugins: [
      jwt({
        jwt: {
          issuer: baseURL,
          audience: baseURL,
          expirationTime: "15m",
        },
      }),
    ],
  });
}

let authInstance: ReturnType<typeof createAuth> | null = null;

/** Lazily creates the BetterAuth instance so builds do not need runtime secrets. */
export function getAuth() {
  if (!authInstance) {
    authInstance = createAuth();
  }
  return authInstance;
}

export type Auth = ReturnType<typeof createAuth>;
