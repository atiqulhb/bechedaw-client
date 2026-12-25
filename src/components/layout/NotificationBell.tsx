"use client";

import { Bell, CheckCheck, Inbox } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAppSession } from "@/components/providers";
import { api, getErrorMessage } from "@/lib/api";
import { cn, timeAgo } from "@/lib/format";
import { useOnClickOutside } from "@/lib/hooks";
import type { AppNotification } from "@/lib/types";

export function NotificationBell() {
  const { user } = useAppSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [marking, setMarking] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const userId = user?.id ?? null;

  const load = useCallback(
    async (showSpinner = false) => {
      if (!userId) return;
      if (showSpinner) setLoading(true);
      try {
        const response = await api.get<{ notifications: AppNotification[]; unread: number }>("/notifications?limit=15");
        setItems(response.data.notifications ?? []);
        setUnread(response.data.unread ?? 0);
      } catch {
        // A failed background poll should not disrupt the page.
      } finally {
        if (showSpinner) setLoading(false);
      }
    },
    [userId],
  );

  useEffect(() => {
    if (!userId) {
      setItems([]);
      setUnread(0);
      return;
    }
    void load();
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 60_000);
    return () => clearInterval(interval);
  }, [userId, load]);

  useOnClickOutside([containerRef], () => setOpen(false), open);

  if (!user) return null;

  const openNotification = async (notification: AppNotification) => {
    setOpen(false);
    if (!notification.isRead) {
      setItems((current) =>
        current.map((item) => (item._id === notification._id ? { ...item, isRead: true } : item)),
      );
      setUnread((count) => Math.max(0, count - 1));
      try {
        await api.patch(`/notifications/${notification._id}/read`);
      } catch {
        // Non-critical: the next poll will reconcile the read state.
      }
    }
    if (notification.link) router.push(notification.link);
  };

  const markAllRead = async () => {
    setMarking(true);
    try {
      await api.patch("/notifications/read-all");
      setItems((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnread(0);
    } catch (error) {
      console.error(getErrorMessage(error));
    } finally {
      setMarking(false);
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void load(true);
        }}
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
        aria-expanded={open}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-forest transition hover:bg-sand"
      >
        <Bell className="h-[19px] w-[19px]" />
        {unread > 0 ? (
          <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-ivory bg-chili px-1 text-[10px] font-bold leading-none text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-12 z-50 w-[min(92vw,370px)] animate-pop overflow-hidden rounded-2xl border border-line bg-paper shadow-lift">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-display text-lg font-medium text-ink">Notifications</p>
            <button
              type="button"
              onClick={markAllRead}
              disabled={marking || unread === 0}
              className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold text-forest transition hover:bg-forest-50 disabled:opacity-40"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </button>
          </div>
          <div className="max-h-[380px] overflow-y-auto">
            {loading && items.length === 0 ? (
              <div className="space-y-3 p-4">
                <div className="skeleton h-12 w-full" />
                <div className="skeleton h-12 w-full" />
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <Inbox className="mb-2 h-7 w-7 text-muted/60" />
                <p className="text-sm font-semibold text-ink">You&apos;re all caught up</p>
                <p className="mt-1 text-xs text-muted">Order updates and listing news will appear here.</p>
              </div>
            ) : (
              <ul className="divide-y divide-line/70">
                {items.map((notification) => (
                  <li key={notification._id}>
                    <button
                      type="button"
                      onClick={() => openNotification(notification)}
                      className={cn(
                        "flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-ivory",
                        !notification.isRead && "bg-forest-50/60",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                          notification.isRead ? "bg-line" : "bg-marigold",
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[13px] font-bold text-ink">{notification.title}</span>
                          <span className="shrink-0 text-[11px] text-muted">{timeAgo(notification.createdAt)}</span>
                        </span>
                        <span className="mt-0.5 block text-[12.5px] leading-relaxed text-muted">
                          {notification.message}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
