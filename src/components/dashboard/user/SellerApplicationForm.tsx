"use client";

import {
  ArrowRight,
  BadgeCheck,
  CircleCheck,
  Clock,
  FileText,
  IdCard,
  Info,
  LockKeyhole,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  TriangleAlert,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { PageHeading } from "@/components/dashboard/ui";
import { useAppSession, useToast } from "@/components/providers";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { ErrorState, Notice } from "@/components/ui/Feedback";
import { ApiError, api, getErrorMessage, getErrorFields } from "@/lib/api";
import { cn, formatDate, timeAgo } from "@/lib/format";
import type { Role, SellerApplication, SellerStatus } from "@/lib/types";

interface ApplicationState {
  application: SellerApplication | null;
  role: Role;
  sellerStatus: SellerStatus | null;
}

interface FormValues {
  businessName: string;
  businessDescription: string;
  nidOrDocument: string;
}

type FormErrors = Partial<Record<keyof FormValues | "form", string>>;

const ALLOWED_DOCUMENT_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_DOCUMENT_BYTES = 8 * 1024 * 1024;

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  const name = values.businessName.trim();
  if (name.length < 2) errors.businessName = "Business name must be at least 2 characters.";
  else if (name.length > 100) errors.businessName = "Keep the business name under 100 characters.";

  const description = values.businessDescription.trim();
  if (description.length < 20) errors.businessDescription = "Tell the admin about your business in at least 20 characters.";
  else if (description.length > 1000) errors.businessDescription = "Keep the description under 1000 characters.";

  const doc = values.nidOrDocument.trim();
  if (!doc) errors.nidOrDocument = "Upload your NID or supporting document, or paste a secure link.";
  else if (!doc.startsWith("cloudinary:") && !/^https?:\/\/\S+$/i.test(doc)) {
    errors.nidOrDocument = "Upload a document or paste a valid https:// link.";
  }
  return errors;
}

export function SellerApplicationForm() {
  const { refresh: refreshSession } = useAppSession();
  const toast = useToast();

  const [state, setState] = useState<ApplicationState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [values, setValues] = useState<FormValues>({ businessName: "", businessDescription: "", nidOrDocument: "" });
  const [errors, setErrors] = useState<FormErrors>({});
  const [documentName, setDocumentName] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [welcome, setWelcome] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const prefilledRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("welcome") === "1") setWelcome(true);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await api.get<ApplicationState>("/seller-applications/me");
      setState(response.data);
    } catch (err) {
      setLoadError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  // Prefill the form when re-applying after a rejection.
  useEffect(() => {
    if (!state || prefilledRef.current) return;
    const app = state.application;
    if (app && app.status === "rejected") {
      prefilledRef.current = true;
      setValues({ businessName: app.businessName ?? "", businessDescription: app.businessDescription ?? "", nidOrDocument: "" });
    }
  }, [state]);

  const setField = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadError(null);

    if (!ALLOWED_DOCUMENT_TYPES.includes(file.type)) {
      setUploadError("Please choose a JPG, PNG, WebP or PDF file.");
      return;
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
      setUploadError("That file is larger than 8 MB. Please compress it or choose a smaller scan.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await api.post<{ reference: string }>("/uploads/document", formData);
      setValues((current) => ({ ...current, nidOrDocument: response.data.reference }));
      setDocumentName(file.name);
      setErrors((current) => ({ ...current, nidOrDocument: undefined, form: undefined }));
      toast.success("Document uploaded securely.");
    } catch (err) {
      setUploadError(
        err instanceof ApiError && err.status === 503
          ? `${err.message} You can paste a secure https:// link to your document below instead.`
          : getErrorMessage(err),
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setErrors({});
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const response = await api.post<SellerApplication>("/seller-applications", {
        businessName: values.businessName.trim(),
        businessDescription: values.businessDescription.trim(),
        nidOrDocument: values.nidOrDocument.trim(),
      });
      toast.success(response.message ?? "Seller application submitted. An admin will review it shortly.");
      setWelcome(false);
      setValues({ businessName: "", businessDescription: "", nidOrDocument: "" });
      setDocumentName("");
      await refreshSession();
      setReloadKey((key) => key + 1);
    } catch (err) {
      const fields = getErrorFields(err) as FormErrors;
      if (Object.keys(fields).length > 0) setErrors(fields);
      else setErrors({ form: getErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyAgain = () => {
    const app = state?.application;
    prefilledRef.current = true;
    setValues({
      businessName: app?.businessName ?? "",
      businessDescription: app?.businessDescription ?? "",
      nidOrDocument: "",
    });
    setDocumentName("");
    setUploadError(null);
    setErrors({});
    setState((current) => (current ? { ...current, application: null } : current));
  };

  /* --------------------------------- States -------------------------------- */

  if (loading && !state) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading seller application">
        <div className="skeleton h-10 w-64" />
        <div className="skeleton h-[420px] rounded-2xl" />
      </div>
    );
  }

  if (loadError && !state) {
    return (
      <ErrorState
        title="We couldn't load your seller application"
        message={loadError}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  if (!state) return null;

  const { application } = state;

  /* Admin */
  if (state.role === "admin") {
    return (
      <div>
        <PageHeading title="Seller applications" description="Admin accounts don't buy or sell on Bechedaw." />
        <div className="card p-6 sm:p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-50 text-forest-700">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <h3 className="mt-4 font-display text-2xl font-medium text-ink">You review seller applications</h3>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Administrators manage the marketplace rather than selling on it. Head to the admin console to review pending
            applications, verify documents and approve or reject applicants.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <ButtonLink href="/dashboard/admin/seller-applications">
              Review seller applications <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            <ButtonLink href="/dashboard/admin" variant="outline">
              Admin overview
            </ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  /* Approved seller */
  if (state.role === "seller" && state.sellerStatus === "approved") {
    return (
      <div>
        <PageHeading
          title="Seller profile"
          description="Your verified seller account and business details."
          actions={
            <ButtonLink href="/dashboard/seller">
              Open seller dashboard <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          }
        />
        <div className="card overflow-hidden">
          <div className="relative overflow-hidden bg-forest px-6 py-7 text-ivory">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.08]"
              style={{ backgroundImage: "radial-gradient(#f7f1e5 1px, transparent 1px)", backgroundSize: "20px 20px" }}
            />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-marigold text-ink">
                <BadgeCheck className="h-8 w-8" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-marigold">Verified seller</p>
                <h3 className="mt-1 font-display text-3xl font-medium leading-tight">
                  {application?.businessName || "Your seller account is approved"}
                </h3>
                <p className="mt-1 text-sm text-ivory/75">
                  {application?.reviewedAt
                    ? `Approved ${formatDate(application.reviewedAt, "long")}.`
                    : "An admin has verified your account."}{" "}
                  You can create listings, follow moderation and fulfil orders.
                </p>
              </div>
            </div>
          </div>
          <div className="grid gap-5 p-6 sm:grid-cols-2 sm:p-7">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">Business name</p>
              <p className="mt-1 font-display text-xl font-medium text-ink">{application?.businessName || "—"}</p>
            </div>
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">Account status</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-forest-700">
                <CircleCheck className="h-4 w-4" /> Approved to sell
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">What you told us</p>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink/80">
                {application?.businessDescription || "—"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 sm:col-span-2">
              <ButtonLink href="/dashboard/seller/listings/create">
                <Sparkles className="h-4 w-4" /> Create your next listing
              </ButtonLink>
              <ButtonLink href="/dashboard/seller/listings" variant="outline">
                Manage listings
              </ButtonLink>
              <ButtonLink href="/dashboard/seller/sales" variant="outline">
                View sales
              </ButtonLink>
            </div>
            <p className="text-[12px] leading-relaxed text-muted sm:col-span-2">
              Need to change your business name or description? Contact support and an admin can update it for you.
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* Pending application */
  if (application && application.status === "pending") {
    return (
      <div>
        <PageHeading
          title="Seller application"
          description="Track the review of your application to become a verified seller."
          actions={
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-paper px-3.5 py-1.5 text-[12.5px] font-bold text-forest transition hover:bg-forest-50"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} /> Refresh status
            </button>
          }
        />
        <div className="card overflow-hidden">
          <div className="border-b border-line bg-marigold-100/70 px-6 py-6">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-paper text-[#7a5205] shadow-paper">
              <Clock className="h-6 w-6" />
            </span>
            <h3 className="mt-3 font-display text-3xl font-medium leading-tight text-ink">Application under review</h3>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/75">
              Thanks for applying! An admin is reviewing your business details and document by hand, usually within one
              business day. You&apos;ll get an in-app notification as soon as a decision is made.
            </p>
            <p className="mt-3 text-[12.5px] font-semibold text-ink/70">
              Submitted {formatDate(application.createdAt, "datetime")} · {timeAgo(application.createdAt)}
            </p>
          </div>
          <div className="grid gap-5 p-6 sm:grid-cols-2 sm:p-7">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">Business name</p>
              <p className="mt-1 font-display text-xl font-medium text-ink">{application.businessName}</p>
            </div>
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">Status</p>
              <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-marigold-100 px-3 py-1 text-[12.5px] font-bold text-[#7a5205]">
                <Clock className="h-3.5 w-3.5" /> Pending approval
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">Business description</p>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink/80">
                {application.businessDescription}
              </p>
            </div>
            <div className="sm:col-span-2 rounded-2xl border border-line bg-ivory/60 p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-ink">
                <ShieldCheck className="h-4 w-4 text-forest-600" /> What happens next
              </p>
              <ol className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-muted">
                <li>1. An admin opens your application and checks your business details and NID.</li>
                <li>2. If everything looks good, your account is upgraded to an approved seller.</li>
                <li>3. You get a notification, and the seller dashboard unlocks for creating listings.</li>
              </ol>
            </div>
          </div>
        </div>
        <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
          While you wait you can keep browsing the marketplace. Questions about verification?{" "}
          <Link href="/contact" className="font-bold text-forest underline-offset-2 hover:underline">
            Contact support
          </Link>
          .
        </p>
      </div>
    );
  }

  /* Rejected — show the reason, then the form to reapply */
  const rejected = application?.status === "rejected";

  return (
    <div>
      <PageHeading
        title={rejected ? "Apply again" : "Become a seller"}
        description="Share a few details about what you sell and upload your NID so an admin can verify you."
      />

      {welcome && !rejected ? (
        <Notice tone="info" title="Welcome to Bechedaw! One last step" className="mb-5">
          Your seller account has been created. Submit your business details and NID below — an admin reviews every
          application by hand before your seller dashboard unlocks.
        </Notice>
      ) : null}

      {rejected ? (
        <div className="mb-5 rounded-2xl border border-chili/25 bg-chili-100/60 p-5">
          <p className="flex items-center gap-2 font-display text-xl font-medium text-chili-600">
            <TriangleAlert className="h-5 w-5" /> Your previous application wasn&apos;t approved
          </p>
          <div className="mt-2 rounded-xl border border-chili/15 bg-paper/70 px-4 py-3">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">Admin&apos;s note</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/85">
              {application?.reviewNote?.trim() || "No specific reason was provided. Please review your details and try again."}
            </p>
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-ink/75">
            {application?.reviewedAt ? `Reviewed ${formatDate(application.reviewedAt, "long")}. ` : ""}
            You can apply again as a buyer account. Update the details below, upload a clear copy of your NID and resubmit
            — there&apos;s no limit on how many times you can apply.
          </p>
          <button
            type="button"
            onClick={handleApplyAgain}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-paper px-4 py-2 text-[12.5px] font-bold text-forest shadow-paper transition hover:bg-ivory"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Start a fresh application
          </button>
        </div>
      ) : (
        <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-forest/20 bg-forest-50/70 px-4 py-3 text-[12.5px] font-semibold text-forest-700">
          <span className="inline-flex items-center gap-1.5">
            <IdCard className="h-4 w-4" /> NID checked by a human
          </span>
          <span className="inline-flex items-center gap-1.5">
            <LockKeyhole className="h-4 w-4" /> Document stored privately
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Store className="h-4 w-4" /> Free to apply
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="card p-5 sm:p-6">
        {errors.form ? (
          <Notice tone="danger" className="mb-5">
            {errors.form}
          </Notice>
        ) : null}

        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-ivory">
            1
          </span>
          <div>
            <h3 className="font-display text-2xl font-medium text-ink">Tell us about your business</h3>
            <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
              This appears on your public seller profile so buyers know who they&apos;re buying from.
            </p>
          </div>
        </div>

        <Field
          label="Business or shop name"
          htmlFor="app-business-name"
          error={errors.businessName}
          hint="Use the name you sell under — your own name is fine if you sell occasionally."
          className="mt-5"
          required
        >
          <Input
            id="app-business-name"
            value={values.businessName}
            onChange={(event) => setField("businessName", event.target.value)}
            placeholder="e.g. Nusrat's Book Nook"
            maxLength={100}
            invalid={Boolean(errors.businessName)}
            disabled={submitting}
          />
        </Field>

        <Field
          label="What do you sell?"
          htmlFor="app-business-description"
          error={errors.businessDescription}
          hint={`${values.businessDescription.trim().length}/1000 characters · minimum 20. Mention what you sell and where you source it.`}
          className="mt-4"
          required
        >
          <Textarea
            id="app-business-description"
            rows={5}
            value={values.businessDescription}
            onChange={(event) => setField("businessDescription", event.target.value)}
            placeholder="e.g. I sell pre-loved books, vinyl records and study lamps from my own collection and local estate sales. Everything is cleaned, tested and photographed honestly before listing."
            maxLength={1000}
            invalid={Boolean(errors.businessDescription)}
            disabled={submitting}
          />
        </Field>

        <div className="mt-7 flex items-start gap-3 border-t border-line pt-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-ivory">
            2
          </span>
          <div>
            <h3 className="font-display text-2xl font-medium text-ink">Verify your identity</h3>
            <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
              Upload a clear photo or scan of your National ID card, passport or trade licence. Only admins can view it.
            </p>
          </div>
        </div>

        <Field
          label="NID or supporting document"
          htmlFor="app-document-link"
          error={errors.nidOrDocument}
          hint="JPG, PNG, WebP or PDF up to 8 MB. Stored privately — never shown on your public profile."
          className="mt-5"
          required
        >
          <div className="rounded-2xl border border-dashed border-forest/25 bg-ivory/60 p-4">
            {values.nidOrDocument.startsWith("cloudinary:") ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-forest/20 bg-forest-50/80 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest text-ivory">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate text-sm font-bold text-forest-700">
                      <CircleCheck className="h-4 w-4 shrink-0" /> {documentName || "Document uploaded securely"}
                    </p>
                    <p className="text-[12px] text-muted">Encrypted at rest · visible to admins only</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading || submitting}
                    className="rounded-full border border-forest/25 bg-paper px-3.5 py-1.5 text-[12.5px] font-bold text-forest transition hover:bg-forest-50 disabled:opacity-50"
                  >
                    {uploading ? "Uploading…" : "Replace"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setField("nidOrDocument", "");
                      setDocumentName("");
                    }}
                    disabled={uploading || submitting}
                    className="rounded-full px-3 py-1.5 text-[12.5px] font-bold text-chili transition hover:bg-chili-100/60 disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading || submitting}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-ivory shadow-[0_10px_24px_-12px_rgba(23,64,45,0.8)] transition hover:bg-forest-700 disabled:pointer-events-none disabled:opacity-55"
                  >
                    {uploading ? (
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-ivory border-t-transparent" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    {uploading ? "Uploading document…" : "Upload document"}
                  </button>
                  <span className="text-[12.5px] text-muted">JPG, PNG, WebP or PDF · max 8 MB</span>
                </div>
                <div className="mt-3">
                  <label htmlFor="app-document-link" className="mb-1.5 block text-[12px] font-bold text-ink/70">
                    Or paste a secure link to your document
                  </label>
                  <Input
                    id="app-document-link"
                    type="url"
                    inputMode="url"
                    value={values.nidOrDocument.startsWith("http") ? values.nidOrDocument : ""}
                    onChange={(event) => setField("nidOrDocument", event.target.value)}
                    placeholder="https://drive.google.com/…"
                    maxLength={600}
                    invalid={Boolean(errors.nidOrDocument)}
                    disabled={submitting || uploading}
                  />
                  <p className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-relaxed text-muted">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    Prefer a link? Make sure anyone with the link can view it, or the admin won&apos;t be able to verify
                    your ID. Using a link skips the private upload storage.
                  </p>
                </div>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
              className="sr-only"
              onChange={handleFileChange}
              tabIndex={-1}
              aria-hidden="true"
            />
          </div>
        </Field>

        {uploadError ? (
          <Notice tone="warning" className="mt-3">
            {uploadError}
          </Notice>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-md text-[12px] leading-relaxed text-muted">
            By applying you confirm the details and document are genuine and agree to Bechedaw&apos;s community rules.
            Providing false information can result in your account being suspended.
          </p>
          <Button type="submit" size="lg" loading={submitting} disabled={submitting || uploading} className="shrink-0">
            {!submitting ? <Send className="h-4 w-4" /> : null}
            {submitting ? "Submitting application…" : rejected ? "Submit new application" : "Submit application"}
          </Button>
        </div>
      </form>
    </div>
  );
}
