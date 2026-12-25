"use client";

import {
  BadgeCheck,
  CircleCheck,
  Clock,
  ExternalLink,
  FileText,
  IdCard,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  TriangleAlert,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Tabs } from "@/components/dashboard/Tabs";
import { PageHeading } from "@/components/dashboard/ui";
import { useToast } from "@/components/providers";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { Input, Textarea } from "@/components/ui/Field";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { api, buildQuery, getAuthToken, getErrorMessage, resolveApiUrl } from "@/lib/api";
import { cn, formatDate, timeAgo } from "@/lib/format";
import type { Pagination as PaginationMeta, SellerApplication, SellerStatus } from "@/lib/types";

type StatusTab = "all" | "pending" | "approved" | "rejected";

interface ApplicationsResponse {
  items: SellerApplication[];
  counts: { pending: number; approved: number; rejected: number; all: number };
  pagination: PaginationMeta;
}

const QUICK_REASONS = [
  "The NID or supporting document is blurry or unreadable. Please upload a clearer photo or scan.",
  "The document doesn't match the applicant's name. Please upload your own valid NID or trade licence.",
  "The business description is too vague. Tell us what you sell and where you source it.",
  "The document link isn't publicly viewable. Please upload the file directly or share an open link.",
];

export function AdminSellerApplications() {
  const toast = useToast();

  const [status, setStatus] = useState<StatusTab>("pending");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<SellerApplication[]>([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0, all: 0 });
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [documentLoadingId, setDocumentLoadingId] = useState<string | null>(null);
  const [approving, setApproving] = useState<SellerApplication | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejecting, setRejecting] = useState<SellerApplication | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);

  // Optional ?status=pending deep link from the overview page.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const initial = new URLSearchParams(window.location.search).get("status");
    if (initial === "all" || initial === "pending" || initial === "approved" || initial === "rejected") {
      setStatus(initial);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQuery({ status, q: query, page, limit: 8 });
      const response = await api.get<ApplicationsResponse>(`/admin/seller-applications${qs}`);
      setItems(response.data.items ?? []);
      setCounts(response.data.counts ?? { pending: 0, approved: 0, rejected: 0, all: 0 });
      setPagination(response.data.pagination ?? null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [status, query, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const tabs: Array<{ value: StatusTab; label: string; count: number }> = [
    { value: "pending", label: "Pending", count: counts.pending },
    { value: "approved", label: "Approved", count: counts.approved },
    { value: "rejected", label: "Rejected", count: counts.rejected },
    { value: "all", label: "All", count: counts.all },
  ];

  /* ------------------------------ View document ------------------------------ */

  const handleViewDocument = async (app: SellerApplication) => {
    if (!app.documentUrl || documentLoadingId) return;
    setDocumentLoadingId(app.id);
    // Open the tab synchronously so popup blockers allow it, then point it at the blob.
    const viewer = window.open("about:blank", "_blank");
    try {
      const token = await getAuthToken();
      const response = await fetch(resolveApiUrl(app.documentUrl), {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        cache: "no-store",
      });
      if (!response.ok) {
        let message = "We couldn't open this document. Please try again.";
        try {
          const payload = (await response.json()) as { message?: string };
          if (payload?.message) message = payload.message;
        } catch {
          /* not JSON — keep the default message */
        }
        throw new Error(message);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      if (viewer) {
        viewer.location.href = objectUrl;
      } else {
        window.open(objectUrl, "_blank", "noopener");
      }
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (err) {
      viewer?.close();
      toast.error(getErrorMessage(err));
    } finally {
      setDocumentLoadingId(null);
    }
  };

  /* -------------------------------- Approve -------------------------------- */

  const handleApprove = async () => {
    if (!approving || actionLoading) return;
    setActionLoading(true);
    try {
      const response = await api.patch<null>(`/admin/seller-applications/${approving.id}/approve`);
      toast.success(response.message ?? "Applicant approved as a seller.");
      setApproving(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setApproving(null);
      setReloadKey((key) => key + 1);
    } finally {
      setActionLoading(false);
    }
  };

  /* -------------------------------- Reject --------------------------------- */

  const closeReject = () => {
    if (actionLoading) return;
    setRejecting(null);
    setRejectError(null);
  };

  const handleReject = async () => {
    if (!rejecting || actionLoading) return;
    const reason = rejectReason.trim();
    if (reason.length < 3) {
      setRejectError("Tell the applicant why (at least 3 characters).");
      return;
    }
    setActionLoading(true);
    try {
      const response = await api.patch<null>(`/admin/seller-applications/${rejecting.id}/reject`, { reason });
      toast.success(response.message ?? "Application rejected and applicant notified.");
      setRejecting(null);
      setRejectError(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setRejecting(null);
      setReloadKey((key) => key + 1);
    } finally {
      setActionLoading(false);
    }
  };

  const openReject = (app: SellerApplication) => {
    setRejectReason("");
    setRejectError(null);
    setRejecting(app);
  };

  return (
    <div>
      <PageHeading
        title="Seller applications"
        description="Verify each applicant's business details and NID before unlocking the seller dashboard. Every decision notifies the applicant."
        actions={
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            aria-label="Refresh applications"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-paper text-forest transition hover:bg-forest-50"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </button>
        }
      />

      {counts.pending > 0 ? (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-marigold/35 bg-marigold-100/70 px-4 py-3 text-[13px] leading-relaxed text-[#6f4a04]">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong className="font-bold">
              {counts.pending} {counts.pending === 1 ? "application is" : "applications are"} waiting for review.
            </strong>{" "}
            Open the NID document, check the name matches the applicant, and approve or reject with a clear reason.
          </p>
        </div>
      ) : null}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          tabs={tabs}
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          label="Filter seller applications by status"
        />
        <label className="relative block w-full sm:max-w-[250px]">
          <span className="sr-only">Search applications</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search business, applicant, email…"
            className="h-10 pl-10 pr-9 text-[13px]"
          />
          {searchInput ? (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted transition hover:bg-sand hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </label>
      </div>

      {error && items.length > 0 ? (
        <div className="mb-4 rounded-2xl border border-chili/25 bg-chili-100/60 px-4 py-3 text-[13px] font-medium text-chili-600">
          {error}
        </div>
      ) : null}

      {loading && !pagination ? (
        <div className="space-y-3" role="status" aria-label="Loading applications">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="skeleton h-52 rounded-2xl" />
          ))}
        </div>
      ) : error && !pagination ? (
        <ErrorState
          title="We couldn't load seller applications"
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-7 w-7" />}
          title={
            query
              ? "No applications match your search"
              : status === "pending"
                ? "No pending applications"
                : status === "all"
                  ? "No seller applications yet"
                  : `No ${status} applications`
          }
          description={
            query
              ? `Nothing matched “${query}”. Try a different name, business or email.`
              : status === "pending"
                ? "You're all caught up. New seller applications will land here for verification."
                : "Applications will show up here as buyers apply to become sellers."
          }
          action={
            query || status !== "pending" ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchInput("");
                  setQuery("");
                  setStatus("pending");
                  setPage(1);
                }}
              >
                Show pending applications
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {items.map((app) => (
              <ApplicationCard
                key={app.id}
                app={app}
                documentLoading={documentLoadingId === app.id}
                onViewDocument={() => handleViewDocument(app)}
                onApprove={() => setApproving(app)}
                onReject={() => openReject(app)}
              />
            ))}
          </div>
          {pagination ? (
            <Pagination
              pagination={pagination}
              onPageChange={setPage}
              label="applications"
              className="mt-5"
            />
          ) : null}
        </>
      )}

      {/* Approve confirmation */}
      <ConfirmDialog
        open={Boolean(approving)}
        title="Approve this seller application?"
        description="The applicant becomes a verified seller, their dashboard unlocks immediately and they receive a notification. Only approve once you've checked their document and business details."
        confirmLabel={actionLoading ? "Approving…" : "Yes, approve seller"}
        cancelLabel="Not yet"
        loading={actionLoading}
        onConfirm={handleApprove}
        onClose={() => {
          if (!actionLoading) setApproving(null);
        }}
      >
        {approving ? (
          <div className="rounded-2xl border border-line bg-ivory/60 p-4">
            <div className="flex items-center gap-2.5">
              <Avatar name={approving.applicant?.name ?? approving.businessName} src={approving.applicant?.image} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">{approving.applicant?.name ?? "Applicant"}</p>
                <p className="truncate text-[12px] text-muted">{approving.applicant?.email}</p>
              </div>
            </div>
            <p className="mt-3 font-display text-xl font-medium text-ink">{approving.businessName}</p>
            <p className="mt-1 line-clamp-3 text-[12.5px] leading-relaxed text-muted">{approving.businessDescription}</p>
          </div>
        ) : null}
      </ConfirmDialog>

      {/* Reject modal with reason */}
      <Modal
        open={Boolean(rejecting)}
        onClose={closeReject}
        title="Reject this application?"
        description="The applicant is notified with your note and can reapply with corrected details or documents."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={closeReject}
              disabled={actionLoading}
              className="inline-flex h-11 items-center justify-center rounded-full border border-forest/20 px-5 text-sm font-semibold text-forest transition hover:bg-forest-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleReject}
              disabled={actionLoading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-chili px-5 text-sm font-semibold text-white transition hover:bg-chili-600 disabled:opacity-60"
            >
              {actionLoading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <TriangleAlert className="h-4 w-4" />
              )}
              {actionLoading ? "Rejecting…" : "Reject application"}
            </button>
          </>
        }
      >
        {rejecting ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-line bg-ivory/60 p-3.5">
              <p className="text-sm font-bold text-ink">{rejecting.businessName}</p>
              <p className="mt-0.5 text-[12.5px] text-muted">
                {rejecting.applicant?.name} · {rejecting.applicant?.email}
              </p>
            </div>

            <div>
              <label htmlFor="application-reject-reason" className="label">
                Note for the applicant <span className="text-chili">*</span>
              </label>
              <Textarea
                id="application-reject-reason"
                rows={4}
                value={rejectReason}
                onChange={(event) => {
                  setRejectReason(event.target.value);
                  setRejectError(null);
                }}
                placeholder="Explain what needs to be fixed so they can reapply successfully."
                maxLength={500}
                invalid={Boolean(rejectError)}
              />
              <div className="mt-1.5 flex items-center justify-between gap-3">
                {rejectError ? (
                  <p role="alert" className="text-[12.5px] font-semibold text-chili-600">
                    {rejectError}
                  </p>
                ) : (
                  <span />
                )}
                <span className="text-[12px] tabular-nums text-muted">{rejectReason.trim().length}/500</span>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Quick reasons</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => {
                      setRejectReason(reason);
                      setRejectError(null);
                    }}
                    className="rounded-full border border-line bg-paper px-3 py-1.5 text-left text-[12px] font-semibold text-ink/75 transition hover:border-forest/35 hover:text-forest"
                  >
                    {reason.length > 44 ? `${reason.slice(0, 44)}…` : reason}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

const STATUS_TONE: Record<SellerStatus, "forest" | "marigold" | "chili"> = {
  approved: "forest",
  pending: "marigold",
  rejected: "chili",
};

function ApplicationCard({
  app,
  documentLoading,
  onViewDocument,
  onApprove,
  onReject,
}: {
  app: SellerApplication;
  documentLoading: boolean;
  onViewDocument: () => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  const applicant = app.applicant;
  const pending = app.status === "pending";

  return (
    <article className="card overflow-hidden">
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={applicant?.name ?? app.businessName} src={applicant?.image} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">{applicant?.name ?? "Unknown applicant"}</p>
              <p className="truncate text-[12.5px] text-muted">{applicant?.email ?? "—"}</p>
              <p className="mt-0.5 text-[11.5px] text-muted">
                Applied {formatDate(app.createdAt, "datetime")} · {timeAgo(app.createdAt)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={STATUS_TONE[app.status]} dot>
              {app.status === "pending" ? "Pending review" : app.status === "approved" ? "Approved" : "Rejected"}
            </Badge>
            {applicant?.isBanned ? <Badge tone="chili">Applicant banned</Badge> : null}
            {applicant && applicant.role === "seller" ? <Badge tone="forest">Seller account</Badge> : null}
          </div>
        </div>

        <div className="grid gap-4 rounded-2xl border border-line bg-ivory/60 p-4 sm:grid-cols-[minmax(0,1fr)_220px]">
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">Business name</p>
            <p className="mt-0.5 flex items-center gap-1.5 font-display text-xl font-medium text-ink">
              <Store className="h-4 w-4 shrink-0 text-forest-600" /> {app.businessName}
            </p>
            <p className="mt-3 text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">What they sell</p>
            <p className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-ink/80">
              {app.businessDescription}
            </p>
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-line bg-paper p-3.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">
              <IdCard className="h-4 w-4 text-forest-600" /> NID / supporting document
            </p>
            {app.documentUrl ? (
              <Button
                variant="outline"
                size="sm"
                onClick={onViewDocument}
                loading={documentLoading}
                disabled={documentLoading}
                className="w-full"
              >
                {!documentLoading ? <FileText className="h-3.5 w-3.5" /> : null}
                {documentLoading ? "Opening document…" : "View document"}
                {!documentLoading ? <ExternalLink className="h-3 w-3" /> : null}
              </Button>
            ) : (
              <p className="text-[12.5px] text-muted">No document attached.</p>
            )}
            <p className="text-[11px] leading-relaxed text-muted">
              Opens in a new tab through a private, admin-only link. Check the photo is clear and the name matches{" "}
              {applicant?.name ?? "the applicant"}.
            </p>
          </div>
        </div>

        {app.status === "rejected" && app.reviewNote ? (
          <div className="rounded-xl border border-chili/25 bg-chili-100/60 px-3.5 py-2.5">
            <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-chili-600">
              <TriangleAlert className="h-3.5 w-3.5" /> Note sent to applicant
            </p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink/80">{app.reviewNote}</p>
          </div>
        ) : null}

        {app.status === "approved" ? (
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-forest-700">
            <BadgeCheck className="h-4 w-4" /> Approved
            {app.reviewedAt ? ` on ${formatDate(app.reviewedAt, "long")}` : ""}
          </p>
        ) : null}

        {pending ? (
          <div className="flex flex-col gap-2 border-t border-line/70 pt-3.5 sm:flex-row sm:items-center">
            <Button size="sm" onClick={onApprove}>
              <CircleCheck className="h-3.5 w-3.5" /> Approve seller
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onReject}
              className="text-chili hover:border-chili/40 hover:bg-chili-100/60"
            >
              <TriangleAlert className="h-3.5 w-3.5" /> Reject with reason…
            </Button>
            <p className="text-[12px] leading-relaxed text-muted sm:ml-auto sm:text-right">
              Approving upgrades their account and unlocks listing creation.
            </p>
          </div>
        ) : null}
      </div>
    </article>
  );
}
