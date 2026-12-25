"use client";

import { LoaderCircle, RotateCcw, Send, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { ASSISTANT_STARTERS } from "@/lib/constants";
import { cn, formatTaka } from "@/lib/format";
import type { AssistantReply, ChatMessage, Listing } from "@/lib/types";

function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function MiniListing({ listing }: { listing: Listing }) {
  const image = listing.images?.[0];
  return (
    <Link
      href={`/listings/${listing.id}`}
      className="flex items-center gap-3 rounded-xl border border-line bg-ivory/70 p-2 transition hover:border-forest/30 hover:bg-paper"
    >
      <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-sand">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-bold text-ink">{listing.title}</span>
        <span className="mt-0.5 block text-[12px] font-semibold text-forest-700">{formatTaka(listing.price)}</span>
      </span>
      <span aria-hidden="true" className="pr-1 text-muted">
        →
      </span>
    </Link>
  );
}

export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 120);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const node = scrollRef.current;
    if (node) node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [messages, sending, open]);

  const send = async (raw: string) => {
    const text = raw.trim().slice(0, 1000);
    if (!text || sending) return;

    const userMessage: ChatMessage = { id: newId(), role: "user", content: text };
    const nextHistory = [...messages, userMessage];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const payload = {
        messages: nextHistory
          .filter((message) => !message.error)
          .slice(-10)
          .map((message) => ({ role: message.role, content: message.content })),
      };
      const response = await api.post<AssistantReply>("/assistant/chat", payload, { auth: false });
      const data = response.data;
      setMessages((current) => [
        ...current,
        {
          id: newId(),
          role: "assistant",
          content: data.reply,
          listings: Array.isArray(data.listings) ? data.listings : [],
        },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        { id: newId(), role: "assistant", content: getErrorMessage(error), error: true },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void send(input);
  };

  const resetChat = () => {
    setMessages([]);
    setInput("");
    inputRef.current?.focus();
  };

  const lastUserMessage = [...messages].reverse().find((message) => message.role === "user");

  return (
    <>
      {/* Launcher */}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Close Bechedaw Assistant" : "Open Bechedaw Assistant"}
        className={cn(
          "fixed bottom-5 right-4 z-[110] inline-flex h-14 items-center gap-2.5 rounded-full bg-forest pl-2.5 pr-5 text-sm font-bold text-ivory shadow-lift transition hover:bg-forest-700 sm:bottom-6 sm:right-6",
          open && "hidden",
        )}
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-marigold text-ink">
          <Sparkles className="h-[18px] w-[18px]" />
        </span>
        Ask Bechedaw
      </button>

      {open ? (
        <section
          aria-label="Bechedaw Assistant chat"
          className="fixed inset-x-3 bottom-4 z-[115] flex h-[min(620px,calc(100dvh-6rem))] animate-pop flex-col overflow-hidden rounded-3xl border border-line bg-ivory shadow-lift sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[404px]"
        >
          {/* Header */}
          <header className="flex items-center gap-3 bg-forest px-4 py-3.5 text-ivory">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-marigold text-ink">
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-semibold leading-tight">Bechedaw Assistant</p>
              <p className="text-[11.5px] text-ivory/70">Answers grounded in live listings</p>
            </div>
            <button
              type="button"
              onClick={resetChat}
              aria-label="Start a new chat"
              title="New chat"
              disabled={sending || messages.length === 0}
              className="rounded-full p-2 text-ivory/80 transition hover:bg-ivory/10 hover:text-ivory disabled:opacity-40"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="rounded-full p-2 text-ivory/80 transition hover:bg-ivory/10 hover:text-ivory"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-paper/50 px-4 py-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col justify-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-50 text-forest">
                  <Sparkles className="h-6 w-6 text-marigold-600" />
                </div>
                <p className="text-center font-display text-xl font-medium leading-snug text-ink">
                  What are you looking for today?
                </p>
                <p className="mx-auto mt-1.5 max-w-[19rem] text-center text-[13px] leading-relaxed text-muted">
                  Describe what you need and your budget. I only recommend real, currently available listings from
                  Bechedaw.
                </p>
                <div className="mt-5 flex flex-col gap-2">
                  {ASSISTANT_STARTERS.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => void send(starter)}
                      className="rounded-full border border-line bg-paper px-4 py-2 text-left text-[13px] font-semibold text-forest transition hover:border-forest/40 hover:bg-forest-50"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}
                >
                  <div
                    className={cn(
                      "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm",
                      message.role === "user"
                        ? "rounded-br-md bg-forest text-ivory"
                        : message.error
                          ? "rounded-bl-md border border-chili/25 bg-chili-100 text-chili-600"
                          : "rounded-bl-md border border-line bg-paper text-ink",
                    )}
                  >
                    <p className="whitespace-pre-line break-words">{message.content}</p>
                    {message.listings && message.listings.length > 0 ? (
                      <div className="mt-2.5 space-y-1.5">
                        {message.listings.map((listing) => (
                          <MiniListing key={listing.id} listing={listing} />
                        ))}
                      </div>
                    ) : null}
                    {message.error && lastUserMessage ? (
                      <button
                        type="button"
                        onClick={() => void send(lastUserMessage.content)}
                        disabled={sending}
                        className="mt-2 text-[12.5px] font-bold underline underline-offset-2 hover:text-chili"
                      >
                        Try again
                      </button>
                    ) : null}
                  </div>
                </div>
              ))
            )}

            {sending ? (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-line bg-paper px-3.5 py-2.5 text-[13px] font-medium text-muted">
                  <LoaderCircle className="h-4 w-4 animate-spin text-forest-600" />
                  Searching live listings…
                </div>
              </div>
            ) : null}
          </div>

          {/* Composer */}
          <form onSubmit={handleSubmit} className="border-t border-line bg-ivory px-3 pb-3 pt-2.5">
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send(input);
                  }
                }}
                rows={1}
                maxLength={1000}
                placeholder="e.g. A sofa under ৳20,000 in Dhaka"
                aria-label="Message the Bechedaw Assistant"
                className="max-h-28 min-h-[46px] flex-1 resize-none rounded-2xl border border-line bg-paper px-3.5 py-3 text-sm text-ink placeholder:text-muted/60 focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/20"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-forest text-ivory transition hover:bg-forest-700 disabled:opacity-45"
              >
                {sending ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Send className="h-[18px] w-[18px]" />}
              </button>
            </div>
            <p className="mt-2 text-center text-[10.5px] text-muted">
              Recommendations come from live listings only. Never share card numbers or OTPs.
            </p>
          </form>
        </section>
      ) : null}
    </>
  );
}
