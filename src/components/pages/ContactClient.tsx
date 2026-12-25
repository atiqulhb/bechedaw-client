"use client";

import { Clock, Mail, MapPin, MessageSquare, Phone, Send, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useAppSession, useToast } from "@/components/providers";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Feedback";
import { ApiError, api, getErrorMessage, getErrorFields } from "@/lib/api";
import { SITE } from "@/lib/constants";

interface ContactForm {
  name: string;
  email: string;
  subject: string;
  message: string;
}

type ContactErrors = Partial<Record<keyof ContactForm | "form", string>>;

const EMPTY: ContactForm = { name: "", email: "", subject: "", message: "" };

const QUICK_TOPICS = [
  "Question about an order",
  "Problem with a seller",
  "Seller application help",
  "Report a listing",
  "Partnership or feedback",
];

function validate(values: ContactForm): ContactErrors {
  const errors: ContactErrors = {};
  if (values.name.trim().length < 2) errors.name = "Please enter your name (at least 2 characters).";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = "Enter a valid email address.";
  if (values.subject.trim().length < 3) errors.subject = "Please add a short subject (at least 3 characters).";
  if (values.message.trim().length < 10) errors.message = "Tell us a little more (at least 10 characters).";
  return errors;
}

export function ContactClient() {
  const { user } = useAppSession();
  const toast = useToast();
  const [values, setValues] = useState<ContactForm>(EMPTY);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const setField = (field: keyof ContactForm, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  };

  const prefill = () => {
    if (!user) return;
    setValues((current) => ({
      ...current,
      name: current.name || user.name,
      email: current.email || user.email,
    }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await api.post(
        "/contact",
        {
          name: values.name.trim(),
          email: values.email.trim(),
          subject: values.subject.trim(),
          message: values.message.trim(),
        },
        { auth: false },
      );
      setSent(true);
      setValues(EMPTY);
      toast.success("Message sent — thanks for reaching out!");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      if (error instanceof ApiError) {
        const fields = getErrorFields(error) as ContactErrors;
        if (Object.keys(fields).length > 0) setErrors(fields);
        else setErrors({ form: error.message });
      } else {
        setErrors({ form: getErrorMessage(error) });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-page py-10 lg:py-14">
      <div className="max-w-2xl">
        <p className="eyebrow">Contact</p>
        <h1 className="mt-1.5 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          We&apos;re here to help.
        </h1>
        <p className="mt-3 text-[15.5px] leading-relaxed text-muted">
          Questions about an order, a seller application or something you spotted on the marketplace? Send us a note
          and a real person on the Bechedaw team will get back to you.
        </p>
      </div>

      <div className="mt-9 grid items-start gap-7 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <section className="card p-6 sm:p-8">
          {sent ? (
            <div className="py-4 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-50 text-forest-700">
                <Send className="h-7 w-7" />
              </div>
              <h2 className="font-display text-3xl font-medium text-ink">Message received!</h2>
              <p className="mx-auto mt-2 max-w-md text-[14.5px] leading-relaxed text-muted">
                Thanks for getting in touch. We&apos;ve saved your message and will reply by email as soon as we can —
                usually within one business day.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                <Button onClick={() => setSent(false)}>Send another message</Button>
                <Link
                  href="/listings"
                  className="inline-flex h-11 items-center justify-center rounded-full border border-forest/25 px-5 text-sm font-semibold text-forest transition hover:bg-forest-50"
                >
                  Keep browsing
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-medium text-ink">Send us a message</h2>
                {user ? (
                  <button
                    type="button"
                    onClick={prefill}
                    className="rounded-full border border-forest/20 px-3.5 py-1.5 text-[12.5px] font-bold text-forest transition hover:bg-forest-50"
                  >
                    Use my account details
                  </button>
                ) : null}
              </div>

              {errors.form ? (
                <Notice tone="danger" title="Your message couldn't be sent">
                  {errors.form}
                </Notice>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Your name" htmlFor="contact-name" error={errors.name} required>
                  <Input
                    id="contact-name"
                    value={values.name}
                    onChange={(event) => setField("name", event.target.value)}
                    placeholder="e.g. Ayesha Rahman"
                    autoComplete="name"
                    maxLength={100}
                    invalid={Boolean(errors.name)}
                  />
                </Field>
                <Field label="Email address" htmlFor="contact-email" error={errors.email} required>
                  <Input
                    id="contact-email"
                    type="email"
                    value={values.email}
                    onChange={(event) => setField("email", event.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    maxLength={150}
                    invalid={Boolean(errors.email)}
                  />
                </Field>
              </div>

              <Field label="Subject" htmlFor="contact-subject" error={errors.subject} required>
                <Input
                  id="contact-subject"
                  value={values.subject}
                  onChange={(event) => setField("subject", event.target.value)}
                  placeholder="What is this about?"
                  maxLength={150}
                  invalid={Boolean(errors.subject)}
                />
              </Field>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setField("subject", topic)}
                    className="rounded-full border border-line bg-ivory px-3 py-1 text-[12px] font-semibold text-ink/70 transition hover:border-forest/40 hover:text-forest"
                  >
                    {topic}
                  </button>
                ))}
              </div>

              <Field
                label="Message"
                htmlFor="contact-message"
                error={errors.message}
                hint={`${values.message.trim().length} / 3000 characters — include an order or listing reference if relevant.`}
                required
              >
                <Textarea
                  id="contact-message"
                  rows={6}
                  value={values.message}
                  onChange={(event) => setField("message", event.target.value)}
                  placeholder="Tell us what happened and how we can help…"
                  maxLength={3000}
                  invalid={Boolean(errors.message)}
                />
              </Field>

              <div className="flex flex-col-reverse items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-center gap-1.5 text-[12px] text-muted">
                  <ShieldCheck className="h-4 w-4 text-forest-600" /> We only use your email to reply to this message.
                </p>
                <Button type="submit" size="lg" loading={submitting} className="w-full sm:w-auto">
                  {!submitting ? <Send className="h-4 w-4" /> : null}
                  {submitting ? "Sending…" : "Send message"}
                </Button>
              </div>
            </form>
          )}
        </section>

        <aside className="space-y-4">
          <div className="card p-6">
            <h2 className="font-display text-xl font-medium text-ink">Reach us directly</h2>
            <ul className="mt-4 space-y-4">
              <li className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                  <Mail className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Email</p>
                  <a href={`mailto:${SITE.email}`} className="break-all text-sm font-bold text-ink hover:text-forest">
                    {SITE.email}
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                  <Phone className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Phone</p>
                  <p className="text-sm font-bold text-ink">{SITE.phone}</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                  <MapPin className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Office</p>
                  <p className="text-sm font-bold text-ink">{SITE.address}</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                  <Clock className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Support hours</p>
                  <p className="text-sm font-bold text-ink">Saturday–Thursday, 10am–7pm</p>
                </div>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-dashed border-forest/25 bg-forest-50/60 p-5">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <MessageSquare className="h-5 w-5 text-forest-600" /> Looking for a quick answer?
            </h3>
            <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-ink/75">
              <li>
                •{" "}
                <Link href="/about#how-it-works" className="font-semibold text-forest underline-offset-2 hover:underline">
                  How buying and selling work
                </Link>
              </li>
              <li>
                •{" "}
                <Link href="/become-seller" className="font-semibold text-forest underline-offset-2 hover:underline">
                  Seller verification &amp; NID requirements
                </Link>
              </li>
              <li>• Or tap “Ask Bechedaw” in the corner to ask our AI assistant about live listings.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
