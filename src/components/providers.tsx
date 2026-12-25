"use client";

import { CircleCheck, CircleX, Info, X } from "lucide-react";
import { usePathname } from "next/navigation";
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api, clearAuthToken, getErrorMessage } from "@/lib/api";
import { authClient, type SessionUser } from "@/lib/auth-client";
import { cn } from "@/lib/format";

/* ---------------------------------- Toasts --------------------------------- */

type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: string;
  tone: ToastTone;
  message: string;
}

interface ToastApi {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <Providers>");
  return context;
}

function ToastViewport({ toasts, dismiss }: { toasts: ToastItem[]; dismiss: (id: string) => void }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-20 z-[160] flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={cn(
            "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lift animate-slide-in",
            toast.tone === "success" && "border-forest-100 bg-forest text-ivory",
            toast.tone === "error" && "border-chili/30 bg-chili text-white",
            toast.tone === "info" && "border-line bg-paper text-ink",
          )}
        >
          {toast.tone === "success" ? (
            <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-marigold" />
          ) : toast.tone === "error" ? (
            <CircleX className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
          )}
          <p className="flex-1 leading-snug">{toast.message}</p>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            aria-label="Dismiss notification"
            className="rounded-full p-0.5 opacity-70 transition hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const push = useCallback(
    (tone: ToastTone, message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((current) => [...current.slice(-3), { id, tone, message }]);
      const timer = setTimeout(() => dismiss(id), tone === "error" ? 6500 : 4200);
      timers.current.set(id, timer);
    },
    [dismiss],
  );

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((timer) => clearTimeout(timer));
      map.clear();
    };
  }, []);

  const apiValue = useMemo<ToastApi>(
    () => ({
      success: (message) => push("success", message),
      error: (message) => push("error", message),
      info: (message) => push("info", message),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={apiValue}>
      {children}
      <ToastViewport toasts={toasts} dismiss={dismiss} />
    </ToastContext.Provider>
  );
}

/* --------------------------------- Session --------------------------------- */

interface SessionApi {
  user: SessionUser | null;
  isLoading: boolean;
  /** Re-reads the BetterAuth session from the database and clears the cached API JWT. */
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionApi | null>(null);

export function useAppSession(): SessionApi {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useAppSession must be used inside <Providers>");
  return context;
}

function SessionProvider({ children }: { children: ReactNode }) {
  const { data, isPending, refetch } = authClient.useSession();
  const toast = useToast();

  const user = useMemo(() => {
    const sessionUser = (data?.user ?? null) as SessionUser | null;
    if (!sessionUser) return null;
    return {
      ...sessionUser,
      role: sessionUser.role ?? "user",
      sellerStatus: sessionUser.sellerStatus ?? null,
    } satisfies SessionUser;
  }, [data]);

  const refresh = useCallback(async () => {
    clearAuthToken();
    try {
      await refetch();
    } catch {
      // A failed refetch should not crash the page; the next request retries.
    }
  }, [refetch]);

  const signOut = useCallback(async () => {
    try {
      await authClient.signOut();
    } catch {
      // Even if the request fails, clear local auth state below.
    }
    clearAuthToken();
    await refresh();
    toast.success("You have been signed out. See you soon!");
  }, [refresh, toast]);

  const value = useMemo<SessionApi>(
    () => ({ user, isLoading: isPending, refresh, signOut }),
    [user, isPending, refresh, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/* --------------------------------- Wishlist -------------------------------- */

interface WishlistApi {
  ids: string[];
  isWishlisted: (listingId: string) => boolean;
  /** Toggles the listing. Optimistically updates; throws on API failure. */
  toggle: (listingId: string) => Promise<boolean>;
  refresh: () => Promise<void>;
}

const WishlistContext = createContext<WishlistApi | null>(null);

export function useWishlist(): WishlistApi {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used inside <Providers>");
  return context;
}

function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAppSession();
  const [ids, setIds] = useState<string[]>([]);
  const userId = user?.id ?? null;

  const load = useCallback(async () => {
    if (!userId) {
      setIds([]);
      return;
    }
    try {
      const response = await api.get<string[]>("/wishlist/ids");
      setIds(Array.isArray(response.data) ? response.data : []);
    } catch {
      setIds([]);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggle = useCallback(
    async (listingId: string) => {
      const response = await api.post<{ wishlisted: boolean }>(`/wishlist/${listingId}`);
      const wishlisted = Boolean(response.data?.wishlisted);
      setIds((current) =>
        wishlisted ? [...new Set([...current, listingId])] : current.filter((id) => id !== listingId),
      );
      return wishlisted;
    },
    [],
  );

  const value = useMemo<WishlistApi>(
    () => ({
      ids,
      isWishlisted: (listingId) => ids.includes(listingId),
      toggle,
      refresh: load,
    }),
    [ids, toggle, load],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

/* ------------------------------- Scroll restore ----------------------------- */

function ScrollToTop() {
  const pathname = usePathname();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

/* --------------------------------- Providers -------------------------------- */

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <SessionProvider>
        <WishlistProvider>
          <Suspense fallback={null}>
            <ScrollToTop />
          </Suspense>
          {children}
        </WishlistProvider>
      </SessionProvider>
    </ToastProvider>
  );
}

export { getErrorMessage };
