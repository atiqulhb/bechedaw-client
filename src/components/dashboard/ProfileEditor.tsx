"use client";

import { Camera, CheckCircle2, Mail, ShieldCheck, Store, Trash2, User } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { PageHeading, Panel } from "@/components/dashboard/ui";
import { useAppSession, useToast } from "@/components/providers";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, SellerStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ErrorState, Notice } from "@/components/ui/Feedback";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { api, getErrorFields, getErrorMessage } from "@/lib/api";
import { formatDate, ROLE_LABELS } from "@/lib/format";
import type { Role, SellerStatus } from "@/lib/types";

interface ProfileRecord {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  sellerStatus: SellerStatus | null;
  phone: string;
  address: string;
  businessName: string;
  businessDescription: string;
  createdAt?: string;
}

interface ProfileForm {
  name: string;
  image: string;
  phone: string;
  address: string;
  businessName: string;
  businessDescription: string;
}

type ProfileErrors = Partial<Record<keyof ProfileForm | "form", string>>;

const EMPTY: ProfileForm = {
  name: "",
  image: "",
  phone: "",
  address: "",
  businessName: "",
  businessDescription: "",
};

export function ProfileEditor({ mode }: { mode: "user" | "seller" }) {
  const { user: sessionUser, refresh } = useAppSession();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [form, setForm] = useState<ProfileForm>(EMPTY);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await api.get<ProfileRecord>("/users/me");
      const data = response.data;
      setProfile(data);
      setForm({
        name: data.name ?? "",
        image: data.image ?? "",
        phone: data.phone ?? "",
        address: data.address ?? "",
        businessName: data.businessName ?? "",
        businessDescription: data.businessDescription ?? "",
      });
    } catch (err) {
      setLoadError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const setField = (field: keyof ProfileForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  };

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErrors((current) => ({ ...current, image: "Choose a JPG, PNG or WebP image." }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((current) => ({ ...current, image: "Profile photo must be smaller than 5 MB." }));
      return;
    }

    setUploading(true);
    setErrors((current) => ({ ...current, image: undefined, form: undefined }));
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await api.post<{ url: string }>("/uploads/image", body);
      if (response.data?.url) {
        setField("image", response.data.url);
        toast.success("Photo uploaded. Click Save changes to apply it.");
      }
    } catch (err) {
      const message = getErrorMessage(err);
      setErrors((current) => ({ ...current, image: message }));
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  const validate = (): ProfileErrors => {
    const next: ProfileErrors = {};
    if (form.name.trim().length < 2) next.name = "Enter your full name (at least 2 characters).";
    if (form.image.trim() && !/^https?:\/\/.+/i.test(form.image.trim())) {
      next.image = "Enter a valid http:// or https:// image URL.";
    }
    if (form.phone.trim() && !/^[0-9+\-\s()]{7,24}$/.test(form.phone.trim())) {
      next.phone = "Enter a valid phone number (7–24 characters).";
    }
    if (form.address.trim().length > 300) {
      next.address = "Keep your address under 300 characters.";
    }
    if (mode === "seller") {
      if (form.businessName.trim().length < 2) {
        next.businessName = "Enter your shop or business name (at least 2 characters).";
      }
      if (form.businessDescription.trim().length > 800) {
        next.businessDescription = "Keep your description under 800 characters.";
      }
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving || uploading) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSaving(true);
    try {
      const payload: Record<string, string | null> = {
        name: form.name.trim(),
        image: form.image.trim() || null,
        phone: form.phone.trim(),
        address: form.address.trim(),
      };
      if (mode === "seller") {
        payload.businessName = form.businessName.trim();
        payload.businessDescription = form.businessDescription.trim();
      }
      const response = await api.patch<ProfileRecord>("/users/me", payload);
      setProfile(response.data);
      setForm({
        name: response.data.name ?? "",
        image: response.data.image ?? "",
        phone: response.data.phone ?? "",
        address: response.data.address ?? "",
        businessName: response.data.businessName ?? "",
        businessDescription: response.data.businessDescription ?? "",
      });
      setSavedAt(new Date());
      await refresh();
      toast.success(response.message ?? "Profile updated successfully.");
    } catch (err) {
      const fields = getErrorFields(err) as ProfileErrors;
      if (Object.keys(fields).length > 0) setErrors(fields);
      else setErrors({ form: getErrorMessage(err) });
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading && !profile) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading profile">
        <div className="skeleton h-10 w-64" />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="skeleton h-96 rounded-2xl" />
          <div className="skeleton h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (loadError && !profile) {
    return <ErrorState title="We couldn't load your profile" message={loadError} onRetry={() => void load()} />;
  }

  const isSellerMode = mode === "seller";
  const displayRole = profile?.role ?? sessionUser?.role ?? "user";
  const previewSrc = form.image.trim() && /^https?:\/\/.+/i.test(form.image.trim()) ? form.image.trim() : null;

  return (
    <div className="space-y-6">
      <PageHeading
        title={isSellerMode ? "Seller profile & business info" : "Profile settings"}
        description={
          isSellerMode
            ? "Keep your shop details, contact info and photo accurate so buyers can trust who they are buying from."
            : "Update your display name, photo, phone number and default delivery address."
        }
      />

      {errors.form ? (
        <Notice tone="danger" title="Couldn't save your profile">
          {errors.form}
        </Notice>
      ) : null}

      {savedAt ? (
        <Notice tone="success" title="Changes saved">
          Your profile was updated at {savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.
        </Notice>
      ) : null}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_310px]">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <Panel title="Profile photo" description="Upload a clear picture or paste a direct image URL.">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative shrink-0">
                <Avatar name={form.name || profile?.name || "U"} src={previewSrc} size="xl" />
              </div>
              <div className="min-w-0 flex-1 space-y-3">
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleUpload}
                    className="sr-only"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    loading={uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {!uploading ? <Camera className="h-4 w-4" /> : null}
                    {uploading ? "Uploading…" : "Upload photo"}
                  </Button>
                  {form.image ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setField("image", "")}
                      className="text-chili hover:bg-chili-100/60"
                    >
                      <Trash2 className="h-4 w-4" /> Remove
                    </Button>
                  ) : null}
                </div>
                <Field label="Or paste image URL" htmlFor="profile-image" error={errors.image}>
                  <Input
                    id="profile-image"
                    type="url"
                    value={form.image}
                    onChange={(event) => setField("image", event.target.value)}
                    placeholder="https://example.com/your-photo.jpg"
                    invalid={Boolean(errors.image)}
                  />
                </Field>
              </div>
            </div>
          </Panel>

          <Panel
            title="Personal details"
            description="Your email address is verified and cannot be changed here."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="profile-name" error={errors.name} required>
                <Input
                  id="profile-name"
                  value={form.name}
                  onChange={(event) => setField("name", event.target.value)}
                  placeholder="Your full name"
                  maxLength={80}
                  invalid={Boolean(errors.name)}
                />
              </Field>
              <Field label="Email address" htmlFor="profile-email">
                <Input id="profile-email" value={profile?.email ?? ""} disabled />
              </Field>
              <Field label="Phone number" htmlFor="profile-phone" error={errors.phone} hint="Used to pre-fill checkout details.">
                <Input
                  id="profile-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(event) => setField("phone", event.target.value)}
                  placeholder="+880 17XX-XXXXXX"
                  maxLength={24}
                  invalid={Boolean(errors.phone)}
                />
              </Field>
              <Field label="Location / address" htmlFor="profile-address" error={errors.address} hint="e.g. Dhanmondi, Dhaka">
                <Input
                  id="profile-address"
                  value={form.address}
                  onChange={(event) => setField("address", event.target.value)}
                  placeholder="Area, city, street address"
                  maxLength={300}
                  invalid={Boolean(errors.address)}
                />
              </Field>
            </div>
          </Panel>

          {isSellerMode ? (
            <Panel
              title="Business information"
              description="Shown publicly alongside your approved listings so buyers know who they're buying from."
            >
              <div className="space-y-4">
                <Field label="Business / shop name" htmlFor="profile-business-name" error={errors.businessName} required>
                  <Input
                    id="profile-business-name"
                    value={form.businessName}
                    onChange={(event) => setField("businessName", event.target.value)}
                    placeholder="e.g. Rafi's Electronics"
                    maxLength={100}
                    invalid={Boolean(errors.businessName)}
                  />
                </Field>
                <Field
                  label="Business description"
                  htmlFor="profile-business-desc"
                  error={errors.businessDescription}
                  hint={`${form.businessDescription.trim().length}/800 characters`}
                >
                  <Textarea
                    id="profile-business-desc"
                    rows={4}
                    value={form.businessDescription}
                    onChange={(event) => setField("businessDescription", event.target.value)}
                    placeholder="Tell buyers what kinds of pre-owned items you specialize in and where you operate."
                    maxLength={800}
                    invalid={Boolean(errors.businessDescription)}
                  />
                </Field>
              </div>
            </Panel>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12.5px] text-muted">
              Changes sync immediately across your dashboards and active listings.
            </p>
            <Button type="submit" size="lg" loading={saving} disabled={saving || uploading}>
              {!saving ? <CheckCircle2 className="h-4 w-4" /> : null}
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>

        <aside className="space-y-4 lg:sticky lg:top-[124px]">
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <Avatar name={form.name || profile?.name || "U"} src={previewSrc} size="md" />
              <div className="min-w-0">
                <p className="truncate font-display text-xl font-medium text-ink">
                  {isSellerMode ? form.businessName || form.name : form.name || profile?.name}
                </p>
                <p className="flex items-center gap-1 truncate text-[12px] text-muted">
                  <Mail className="h-3.5 w-3.5 shrink-0" /> {profile?.email}
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <Badge tone={displayRole === "admin" ? "chili" : displayRole === "seller" ? "forest" : "sky"}>
                {ROLE_LABELS[displayRole]}
              </Badge>
              {profile?.sellerStatus ? <SellerStatusBadge status={profile.sellerStatus} /> : null}
            </div>
            {profile?.createdAt ? (
              <p className="mt-4 border-t border-line pt-3 text-[12px] text-muted">
                Member since {formatDate(profile.createdAt, "long")}
              </p>
            ) : null}
          </div>

          <div className="rounded-2xl border border-dashed border-forest/25 bg-forest-50/60 p-5">
            <p className="flex items-center gap-2 text-sm font-bold text-forest">
              {isSellerMode ? <Store className="h-4 w-4" /> : <User className="h-4 w-4" />} Account shortcuts
            </p>
            <ul className="mt-3 space-y-2 text-[13px] font-semibold text-forest-700">
              {isSellerMode ? (
                <>
                  <li>
                    <Link href="/dashboard/seller/listings" className="hover:underline">
                      Manage my listings →
                    </Link>
                  </li>
                  <li>
                    <Link href="/dashboard/seller/purchases" className="hover:underline">
                      View my purchases →
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link href="/dashboard/user/orders" className="hover:underline">
                      Track my orders →
                    </Link>
                  </li>
                  <li>
                    <Link href="/dashboard/user/become-seller" className="hover:underline">
                      {displayRole === "seller" ? "View seller status →" : "Apply to become a seller →"}
                    </Link>
                  </li>
                </>
              )}
            </ul>
            <p className="mt-3 flex items-start gap-1.5 border-t border-forest/15 pt-3 text-[11.5px] leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-600" />
              Your phone and address are never shown publicly on listings — only shared on confirmed orders.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
