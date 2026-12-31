"use client";

import { BadgeCheck, Check, Eye, EyeOff, ShieldCheck, ShoppingBag, Store } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { useAppSession, useToast } from "@/components/providers";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Feedback";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/format";

type AccountType = "user" | "seller";

const SELLER_PERKS = [
  "Free to apply — an admin verifies your details and NID",
  "List up to any number of items once approved",
  "Every listing gets a human review, building buyer trust",
  "Paid orders include the buyer's delivery details, ready to ship",
];

const BUYER_PERKS = [
  "Reserve items instantly and pay through Stripe's secure checkout",
  "Save favourites to your wishlist and track every order",
  "Leave reviews after delivery to help the community",
  "Chat with the Bechedaw Assistant to find things faster",
];

function safeNext(value: string | null): string {
  if (!value) return "";
  if (value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/login") && !value.startsWith("/register")) {
    return value;
  }
  return "";
}

function passwordScore(password: string): number {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(score, 5);
}

export function RegisterClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading, refresh } = useAppSession();
  const toast = useToast();

  const next = safeNext(searchParams.get("next"));
  const initialType: AccountType = searchParams.get("type") === "seller" ? "seller" : "user";

  const [accountType, setAccountType] = useState<AccountType>(initialType);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [image, setImage] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isLoading || submitting || !user) return;
    if (next) {
      router.replace(next);
    } else if (user.role === "admin") router.replace("/dashboard/admin");
    else if (user.role === "seller" && user.sellerStatus === "approved") router.replace("/dashboard/seller");
    else router.replace("/dashboard/user");
  }, [isLoading, submitting, user, next, router]);

  const switchType = (type: AccountType) => {
    setAccountType(type);
    setErrors((current) => ({ ...current, type: undefined, form: undefined }));
  };

  const validate = () => {
    const nextErrors: Record<string, string | undefined> = {};
    if (name.trim().length < 2) nextErrors.name = "Enter your full name (at least 2 characters).";
    if (!email.trim()) nextErrors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (image.trim() && !/^https?:\/\/\S+$/i.test(image.trim())) {
      nextErrors.image = "Enter a valid photo URL starting with http:// or https://, or leave it blank.";
    }
    if (password.length < 8) nextErrors.password = "Password must be at least 8 characters.";
    else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
      nextErrors.password = "Include at least one uppercase and one lowercase letter.";
    }
    if (confirm !== password) nextErrors.confirm = "Passwords do not match.";
    if (!agree) nextErrors.agree = "Please accept the community rules to continue.";
    return nextErrors;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        image: image.trim() || undefined,
        password,
        role: accountType,
      } as Parameters<typeof authClient.signUp.email>[0]);

      if (result.error) {
        const message = result.error.message || "";
        if (result.error.code === "USER_ALREADY_EXISTS" || /already exists|already registered/i.test(message)) {
          setErrors({
            email: "An account with this email already exists.",
            form: "Try signing in instead, or register with a different email address.",
          });
        } else {
          setErrors({ form: message || "We couldn't create your account. Please try again." });
        }
        return;
      }

      await refresh();

      if (accountType === "seller") {
        toast.success("Seller account created! Next, tell us about your business to get verified.");
        router.replace("/dashboard/user/become-seller?welcome=1");
      } else {
        toast.success("Welcome to Bechedaw! Your buyer account is ready.");
        router.replace(next || "/dashboard/user?welcome=1");
      }
    } catch {
      setErrors({ form: "Something went wrong while creating your account. Please try again in a moment." });
    } finally {
      setSubmitting(false);
    }
  };

  const score = passwordScore(password);
  const isSeller = accountType === "seller";
  const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : "/login";

  return (
    <div className="paper-grain relative overflow-hidden">
      <div className="container-page py-10 lg:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 text-center">
            <Link href="/" className="inline-flex items-center gap-2 text-forest">
              <LogoMark className="h-8 w-8" />
              <span className="font-display text-xl font-semibold tracking-tight">Bechedaw</span>
            </Link>
            <p className="eyebrow mt-5">Join the community</p>
            <h1 className="mt-1.5 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
              Create your Bechedaw account
            </h1>
            <p className="mx-auto mt-2.5 max-w-xl text-[15px] leading-relaxed text-muted">
              Start as a buyer to shop safely, or register as a seller to apply for verification and start listing.
              It&apos;s free either way.
            </p>
          </div>

          <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            {/* Form card */}
            <section className="card p-6 sm:p-8">
              <div className="grid grid-cols-2 gap-2 rounded-2xl bg-ivory p-1.5" role="tablist" aria-label="Account type">
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isSeller}
                  onClick={() => switchType("user")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition",
                    !isSeller ? "bg-forest text-ivory shadow-paper" : "text-ink/70 hover:bg-paper hover:text-forest",
                  )}
                >
                  <ShoppingBag className="h-4 w-4" /> I want to buy
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isSeller}
                  onClick={() => switchType("seller")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition",
                    isSeller ? "bg-forest text-ivory shadow-paper" : "text-ink/70 hover:bg-paper hover:text-forest",
                  )}
                >
                  <Store className="h-4 w-4" /> I want to sell
                </button>
              </div>

              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-dashed border-forest/25 bg-forest-50/60 px-4 py-3 text-[13px] leading-relaxed text-ink/80">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
                {isSeller ? (
                  <span>
                    <strong className="font-bold text-forest-700">Seller registration:</strong> your account starts
                    with a <em>pending</em> seller status. After signing up, you&apos;ll share your business details
                    and NID so an admin can verify you. You can still shop as a buyer in the meantime.
                  </span>
                ) : (
                  <span>
                    <strong className="font-bold text-forest-700">Buyer account:</strong> shop, reserve items, pay via
                    Stripe and track deliveries right away. You can apply to become a seller any time from your
                    dashboard.
                  </span>
                )}
              </div>

              {errors.form ? (
                <Notice tone="danger" className="mt-4" title="Couldn't create your account">
                  {errors.form}
                </Notice>
              ) : null}

              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                <Field label="Full name" htmlFor="register-name" error={errors.name} required>
                  <Input
                    id="register-name"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      setErrors((current) => ({ ...current, name: undefined, form: undefined }));
                    }}
                    placeholder={isSeller ? "e.g. Rafi Ahmed" : "e.g. Ayesha Rahman"}
                    maxLength={80}
                    invalid={Boolean(errors.name)}
                    autoFocus
                  />
                </Field>

                <Field label="Email address" htmlFor="register-email" error={errors.email} required>
                  <Input
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setErrors((current) => ({ ...current, email: undefined, form: undefined }));
                    }}
                    placeholder="you@example.com"
                    maxLength={150}
                    invalid={Boolean(errors.email)}
                  />
                </Field>

                <Field
                  label="Profile photo URL (optional)"
                  htmlFor="register-image"
                  error={errors.image}
                  hint="Paste a link to a square photo (https://…). You can upload or change it later in Profile settings."
                >
                  <div className="flex items-center gap-3">
                    <Avatar
                      name={name.trim() || "New member"}
                      src={image.trim() && /^https?:\/\/\S+$/i.test(image.trim()) ? image.trim() : null}
                      size="lg"
                    />
                    <Input
                      id="register-image"
                      type="url"
                      inputMode="url"
                      autoComplete="url"
                      value={image}
                      onChange={(event) => {
                        setImage(event.target.value);
                        setErrors((current) => ({ ...current, image: undefined, form: undefined }));
                      }}
                      placeholder="https://example.com/your-photo.jpg"
                      maxLength={600}
                      invalid={Boolean(errors.image)}
                    />
                  </div>
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Password" htmlFor="register-password" error={errors.password} required>
                    <div className="relative">
                      <Input
                        id="register-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);
                          setErrors((current) => ({ ...current, password: undefined, form: undefined }));
                        }}
                        placeholder="8+ chars, A-Z & a-z"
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

                  <Field label="Confirm password" htmlFor="register-confirm" error={errors.confirm} required>
                    <Input
                      id="register-confirm"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={confirm}
                      onChange={(event) => {
                        setConfirm(event.target.value);
                        setErrors((current) => ({ ...current, confirm: undefined, form: undefined }));
                      }}
                      placeholder="Type it again"
                      invalid={Boolean(errors.confirm)}
                    />
                  </Field>
                </div>

                {password ? (
                  <div>
                    <div className="flex gap-1.5" aria-hidden="true">
                      {[0, 1, 2, 3, 4].map((index) => (
                        <span
                          key={index}
                          className={cn(
                            "h-1.5 flex-1 rounded-full transition",
                            index < score
                              ? score <= 2
                                ? "bg-chili"
                                : score === 3
                                  ? "bg-marigold"
                                  : "bg-forest-600"
                              : "bg-sand",
                          )}
                        />
                      ))}
                    </div>
                    <p className="mt-1.5 text-[12px] text-muted">
                      Password strength:{" "}
                      <span className="font-semibold text-ink">
                        {score <= 2 ? "Weak" : score === 3 ? "Okay" : score === 4 ? "Good" : "Strong"}
                      </span>{" "}
                      — mix upper and lower case, numbers and a symbol.
                    </p>
                  </div>
                ) : null}

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-ivory/60 px-3.5 py-3 text-[13px] leading-relaxed text-ink/80">
                  <input
                    type="checkbox"
                    checked={agree}
                    onChange={(event) => {
                      setAgree(event.target.checked);
                      setErrors((current) => ({ ...current, agree: undefined }));
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#17402d]"
                  />
                  <span>
                    I agree to be a kind, honest member of the Bechedaw community — accurate listings, respectful
                    messages and secure payments only.
                    {errors.agree ? <span className="mt-1 block font-medium text-chili">{errors.agree}</span> : null}
                  </span>
                </label>

                <Button type="submit" size="lg" loading={submitting} className="w-full">
                  {submitting
                    ? "Creating your account…"
                    : isSeller
                      ? "Create seller account & continue"
                      : "Create free buyer account"}
                </Button>
              </form>

              <p className="mt-5 text-center text-sm text-muted">
                Already have an account?{" "}
                <Link href={loginHref} className="font-bold text-forest underline-offset-2 hover:underline">
                  Sign in
                </Link>
              </p>
            </section>

            {/* Side panel */}
            <aside className="space-y-4">
              <div className="relative overflow-hidden rounded-[1.5rem] bg-forest p-6 text-ivory sm:p-7">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-[0.08]"
                  style={{ backgroundImage: "radial-gradient(#f7f1e5 1px, transparent 1px)", backgroundSize: "20px 20px" }}
                />
                <div className="relative">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-marigold text-ink">
                    {isSeller ? <Store className="h-5 w-5" /> : <ShoppingBag className="h-5 w-5" />}
                  </span>
                  <h2 className="mt-4 font-display text-2xl font-medium leading-snug">
                    {isSeller ? "Everything you need to sell with confidence." : "Shop second-hand, feel first-class."}
                  </h2>
                  <ul className="mt-4 space-y-2.5">
                    {(isSeller ? SELLER_PERKS : BUYER_PERKS).map((perk) => (
                      <li key={perk} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-ivory/85">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-marigold/20 text-marigold">
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                        {perk}
                      </li>
                    ))}
                  </ul>
                  {isSeller ? (
                    <p className="mt-5 rounded-xl border border-ivory/15 bg-ivory/[0.06] px-3.5 py-3 text-[12.5px] leading-relaxed text-ivory/70">
                      After signing up you&apos;ll be taken to the seller application form. Approvals usually take less
                      than one business day.
                    </p>
                  ) : (
                    <p className="mt-5 rounded-xl border border-ivory/15 bg-ivory/[0.06] px-3.5 py-3 text-[12.5px] leading-relaxed text-ivory/70">
                      Changed your mind about selling later? Apply from your buyer dashboard whenever you&apos;re ready.
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-line bg-paper p-5 shadow-paper">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-semibold leading-snug text-ink">
                      Your security comes first
                    </h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted">
                      Passwords are hashed by BetterAuth, sessions are HTTP-only cookies, and card payments are handled
                      entirely by Stripe. Bechedaw never stores your card details.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
