"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useToast } from "@/components/providers";

export function NewsletterForm() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    setSubscribed(true);
    setEmail("");
    toast.success("Subscribed! You'll hear about standout pre-loved finds.");
  };

  if (subscribed) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-ivory/15 bg-ivory/[0.08] px-4 py-3 text-sm font-semibold text-ivory">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-marigold" />
        Thanks for subscribing to Bechedaw updates!
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full max-w-md">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="footer-newsletter" className="sr-only">
          Email address for newsletter
        </label>
        <input
          id="footer-newsletter"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (error) setError(null);
          }}
          placeholder="you@example.com"
          className="h-11 flex-1 rounded-full border border-ivory/20 bg-ivory/10 px-4 text-sm text-ivory placeholder:text-ivory/45 focus:border-marigold focus:outline-none focus:ring-2 focus:ring-marigold/30"
        />
        <button
          type="submit"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-marigold px-5 text-sm font-bold text-ink transition hover:bg-marigold-600"
        >
          Subscribe <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 pl-2 text-xs font-semibold text-marigold">
          {error}
        </p>
      ) : null}
    </form>
  );
}
