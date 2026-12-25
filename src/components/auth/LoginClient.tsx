"use client";

import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck, ShoppingBag, Store, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { useAppSession, useToast } from "@/components/providers";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Feedback";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/format";

const DEMO_ACCOUNTS = [
  { role: "Buyer", email: "buyer@bechedaw.com", password: "Buyer@1234", icon: ShoppingBag, tone: "sky" },
  { role: "Seller", email: "seller@bechedaw.com", password: "Seller@1234", icon: Store, tone: "forest" },
  { role: "Admin", email: "admin@bechedaw.com", password: "Admin@1234", icon: ShieldCheck, tone: "marigold" },
] as const;

function safeNext(value: string | null): string {
  if (!value) return "";
  if (value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/login") && !value.startsWith("/register")) {
    return value;
  }
  return "";
}

function homeFor(user: { role?: string | null; sellerStatus?: string | null } | null | undefined): string {
  if (user?.role === "admin") return "/dashboard/admin";
  if (user?.role === "seller" && user?.sellerStatus === "approved") return "/dashboard/seller";
  return "/dashboard/user";
}

export function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading, refresh } = useAppSession();
  const toast = useToast();

  const next = safeNext(searchParams.get("next"));
  const registered = searchParams.get("registered") === "1";
  const expired = searchParams.get("expired") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  // If already signed in, send the visitor where they were going.
  useEffect(() => {
    if (isLoading || submitting || !user) return;
    router.replace(next || homeFor(user));
  }, [isLoading, submitting, user, next, router]);

  const validate = () => {
    const nextErrors: typeof errors = {};
    if (!email.trim()) nextErrors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!password) nextErrors.password = "Enter your password.";
    return nextErrors;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
        rememberMe: true,
      });

      if (result.error) {
        const message = result.error.message || "We couldn't sign you in with those details.";
        setErrors({
          form: /verified|verify/i.test(message)
            ? "Please verify your email address before signing in."
            : "Email or password is incorrect. Please check your details and try again.",
        });
        return;
      }

      await refresh();
      const signedIn = result.data?.user as { role?: string | null; sellerStatus?: string | null } | undefined;
      toast.success("Welcome back! You're signed in.");
      router.replace(next || homeFor(signedIn));
    } catch {
      setErrors({ form: "Something went wrong while signing in. Please try again in a moment." });
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrors({});
  };

  return (
    <div className="paper-grain relative overflow-hidden">
      <div className="container-page grid items-stretch gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:py-16">
        {/* Left: form */}
        <section className="mx-auto w-full max-w-xl">
          <div className="card p-6 sm:p-9">
            <Link href="/" className="inline-flex items-center gap-2 text-forest">
              <LogoMark className="h-8 w-8" />
              <span className="font-display text-xl font-semibold tracking-tight">Bechedaw</span>
            </Link>
            <p className="eyebrow mt-7">Welcome back</p>
            <h1 className="mt-1 font-display text-4xl font-medium tracking-tight text-ink">Sign in to your account</h1>
            <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
              Track orders, manage your wishlist, follow your listings or keep the marketplace safe.
            </p>

            {registered ? (
              <Notice tone="success" className="mt-5" title="Account created">
                You&apos;re all set. Sign in below to continue.
              </Notice>
            ) : null}
            {expired ? (
              <Notice tone="warning" className="mt-5" title="Please sign in again">
                Your session has ended. Sign in to pick up where you left off.
              </Notice>
            ) : null}
            {errors.form ? (
              <Notice tone="danger" className="mt-5" title="Couldn't sign in">
                {errors.form}
              </Notice>
            ) : null}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <Field label="Email address" htmlFor="login-email" error={errors.email} required>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setErrors((current) => ({ ...current, email: undefined, form: undefined }));
                  }}
                  placeholder="you@example.com"
                  invalid={Boolean(errors.email)}
                  autoFocus
                />
              </Field>

              <Field label="Password" htmlFor="login-password" error={errors.password} required>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setErrors((current) => ({ ...current, password: undefined, form: undefined }));
                    }}
                    placeholder="Your password"
                    className="pr-12"
                    invalid={Boolean(errors.password)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-ivory hover:text-forest"
                  >
                    {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                  </button>
                </div>
              </Field>

              <Button type="submit" size="lg" loading={submitting} className="w-full">
                {!submitting ? <LockKeyhole className="h-[18px] w-[18px]" /> : null}
                {submitting ? "Signing you in…" : "Sign in"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
              New to Bechedaw?{" "}
              <Link
                href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
                className="font-bold text-forest underline-offset-2 hover:underline"
              >
                Create a free account
              </Link>
            </p>
          </div>
        </section>

        {/* Right: demo accounts + trust */}
        <aside className="mx-auto flex w-full max-w-xl flex-col gap-4">
          <div className="rounded-[1.5rem] border border-line bg-paper p-6 shadow-paper">
            <p className="eyebrow">Trying Bechedaw out?</p>
            <h2 className="mt-1 font-display text-2xl font-medium text-ink">Demo accounts for every role</h2>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
              Use any of these seeded accounts to explore the buyer, seller and admin experiences. Tap one to fill the
              form automatically.
            </p>
            <div className="mt-4 space-y-2.5">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => fillDemo(account.email, account.password)}
                  className="group flex w-full items-center gap-3 rounded-2xl border border-line bg-ivory/70 px-3.5 py-3 text-left transition hover:border-forest/35 hover:bg-paper"
                >
                  <span
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                      account.tone === "sky"
                        ? "border-sky/20 bg-sky-100 text-sky"
                        : account.tone === "forest"
                          ? "border-forest-100 bg-forest-50 text-forest-700"
                          : "border-marigold/30 bg-marigold-100 text-[#7a5205]",
                    )}
                  >
                    <account.icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-bold text-ink">{account.role}</span>
                    <span className="block truncate text-[12px] text-muted">
                      {account.email} · {account.password}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-forest" />
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
              Demo data is created by the server seed script. On a fresh deployment, run <code>npm run seed</code> in
              the server project.
            </p>
          </div>

          <div className="rounded-[1.5rem] bg-forest p-6 text-ivory">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-marigold text-ink">
              <UserRound className="h-5 w-5" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-medium leading-snug">One account, three journeys.</h2>
            <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-ivory/75">
              <li>• Buyers shop, save items, pay securely and leave reviews.</li>
              <li>• Sellers apply for verification, list items and fulfil sales.</li>
              <li>• Admins approve sellers, moderate listings and handle refunds.</li>
            </ul>
            <p className="mt-4 text-[12.5px] text-ivory/60">
              Sellers are verified before they can list. Want to sell?{" "}
              <Link href="/become-seller" className="font-bold text-marigold underline-offset-2 hover:underline">
                See how it works
              </Link>
              .
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
