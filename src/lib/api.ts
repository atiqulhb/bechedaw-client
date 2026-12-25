import type { FieldError } from "./types";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");

/** Turns an API-relative path (e.g. "/admin/orders/abc") into an absolute URL. */
export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE}${path.startsWith("/") ? "" : "/"}${path}`;
}

export class ApiError extends Error {
  status: number;
  errors?: FieldError[];

  constructor(status: number, message: string, errors?: FieldError[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
  errors?: FieldError[];
}

type TokenCache = { token: string; expiresAt: number } | null;
let tokenCache: TokenCache = null;
let inflightToken: Promise<string | null> | null = null;

/** Drops the cached JWT (call on sign-out or after a 401). */
export function clearAuthToken() {
  tokenCache = null;
}

/**
 * Fetches a short-lived BetterAuth JWT from the Next.js app's own
 * /api/auth/token endpoint. The Express API accepts this as a Bearer token.
 */
export async function getAuthToken(force = false): Promise<string | null> {
  if (!force && tokenCache && tokenCache.expiresAt > Date.now()) return tokenCache.token;
  if (typeof window === "undefined") return null;
  if (inflightToken) return inflightToken;

  inflightToken = (async () => {
    try {
      const response = await fetch("/api/auth/token", {
        credentials: "include",
        cache: "no-store",
      });
      if (!response.ok) return null;
      const payload = (await response.json()) as { token?: string };
      if (!payload?.token) return null;
      tokenCache = { token: payload.token, expiresAt: Date.now() + 8 * 60 * 1000 };
      return payload.token;
    } catch {
      return null;
    } finally {
      inflightToken = null;
    }
  })();

  return inflightToken;
}

export interface ApiOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  /** Attach the BetterAuth JWT. Defaults to true. */
  auth?: boolean;
  /** Internal: prevents infinite retry loops. */
  _retried?: boolean;
}

function isBodyInit(value: unknown): value is BodyInit {
  return (
    typeof value === "string" ||
    (typeof FormData !== "undefined" && value instanceof FormData) ||
    (typeof URLSearchParams !== "undefined" && value instanceof URLSearchParams) ||
    (typeof Blob !== "undefined" && value instanceof Blob) ||
    (typeof ArrayBuffer !== "undefined" && value instanceof ArrayBuffer)
  );
}

/**
 * Low-level fetch wrapper for the Bechedaw Express API.
 * Returns the full `{ success, data, message }` envelope.
 */
export async function apiFetch<T = unknown>(path: string, options: ApiOptions = {}): Promise<ApiEnvelope<T>> {
  const { body, auth = true, headers, _retried, ...rest } = options;
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;

  const finalHeaders = new Headers(headers);
  if (!isForm && body !== undefined && !finalHeaders.has("Content-Type")) {
    finalHeaders.set("Content-Type", "application/json");
  }
  finalHeaders.set("Accept", "application/json");

  if (auth) {
    const token = await getAuthToken(Boolean(_retried));
    if (token) finalHeaders.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: finalHeaders,
      body: body === undefined ? undefined : isBodyInit(body) || isForm ? (body as BodyInit) : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      0,
      "Could not reach the Bechedaw server. Please check your connection and try again in a moment.",
    );
  }

  // An expired JWT is refreshed once automatically.
  if (response.status === 401 && auth && !_retried) {
    clearAuthToken();
    return apiFetch<T>(path, { ...options, _retried: true });
  }

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload) {
    const message =
      payload?.message ||
      (response.status === 403
        ? "You do not have permission to do that."
        : response.status === 404
          ? "We could not find what you were looking for."
          : "Something went wrong. Please try again.");
    throw new ApiError(response.status, message, payload?.errors);
  }

  return payload;
}

export const api = {
  get: <T>(path: string, options: ApiOptions = {}) => apiFetch<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options: ApiOptions = {}) =>
    apiFetch<T>(path, { ...options, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, options: ApiOptions = {}) =>
    apiFetch<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options: ApiOptions = {}) => apiFetch<T>(path, { ...options, method: "DELETE" }),
};

/** Builds a query string, skipping empty, nullish and default values. */
export function buildQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}

export function getErrorFields(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !error.errors) return {};
  const map: Record<string, string> = {};
  for (const issue of error.errors) {
    if (!map[issue.field]) map[issue.field] = issue.message;
  }
  return map;
}
