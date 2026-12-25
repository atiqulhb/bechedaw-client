"use client";

import {
  ArrowLeft,
  CircleCheck,
  CloudUpload,
  ImagePlus,
  Info,
  LockKeyhole,
  RefreshCw,
  Save,
  Sparkles,
  Star,
  TriangleAlert,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { PageHeading } from "@/components/dashboard/ui";
import { useToast } from "@/components/providers";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { ErrorState, Notice } from "@/components/ui/Feedback";
import { ApiError, api, getErrorMessage, getErrorFields } from "@/lib/api";
import { CONDITIONS, DHAKA_AREAS } from "@/lib/constants";
import { isValidImageUrl } from "@/lib/format";
import type { Category, Listing, ListingCondition } from "@/lib/types";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES = 6;
const MAX_PRICE = 10000000;

interface FormValues {
  title: string;
  description: string;
  price: string;
  categoryId: string;
  condition: ListingCondition;
  location: string;
}

type FormErrors = Partial<Record<keyof FormValues | "images" | "form", string>>;

const EMPTY_VALUES: FormValues = {
  title: "",
  description: "",
  price: "",
  categoryId: "",
  condition: "used",
  location: "",
};

function validate(values: FormValues, images: string[]): FormErrors {
  const errors: FormErrors = {};
  const title = values.title.trim();
  if (title.length < 5) errors.title = "Title must be at least 5 characters.";
  else if (title.length > 120) errors.title = "Keep the title under 120 characters.";

  const description = values.description.trim();
  if (description.length < 20) errors.description = "Describe the item in at least 20 characters.";
  else if (description.length > 4000) errors.description = "Keep the description under 4000 characters.";

  const priceRaw = values.price.trim();
  if (!priceRaw) errors.price = "Enter a price in BDT.";
  else if (!/^\d+$/.test(priceRaw)) errors.price = "Price must be a whole number of BDT (no decimals or commas).";
  else {
    const price = Number(priceRaw);
    if (price < 1) errors.price = "Price must be at least ৳1.";
    else if (price > MAX_PRICE) errors.price = "Price cannot exceed ৳1,00,00,000.";
  }

  if (!values.categoryId) errors.categoryId = "Choose a category.";
  if (!["new", "like-new", "used", "refurbished"].includes(values.condition)) {
    errors.condition = "Choose the item's condition.";
  }
  const location = values.location.trim();
  if (location.length < 2) errors.location = "Tell buyers where the item is located.";
  else if (location.length > 80) errors.location = "Keep the location under 80 characters.";

  if (images.length === 0) errors.images = "Add at least one photo.";
  else if (images.length > MAX_IMAGES) errors.images = `You can add up to ${MAX_IMAGES} photos.`;
  return errors;
}

function foldErrors(raw: Record<string, string>): FormErrors {
  const errors: FormErrors = {};
  for (const [key, message] of Object.entries(raw)) {
    if (key === "images" || key.startsWith("images.")) {
      if (!errors.images) errors.images = message;
    } else if (key in EMPTY_VALUES) {
      errors[key as keyof FormValues] = message;
    } else if (!errors.form) {
      errors.form = message;
    }
  }
  return errors;
}

export function SellerListingForm({ listingId }: { listingId?: string }) {
  const isEdit = Boolean(listingId);
  const router = useRouter();
  const toast = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [images, setImages] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState("");
  const [imageUrlError, setImageUrlError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const prefillKeyRef = useRef<string | null>(null);

  /* ------------------------------- Load data ------------------------------- */

  useEffect(() => {
    let cancelled = false;
    setCategoriesLoading(true);
    api
      .get<Category[]>("/categories", { auth: false })
      .then((response) => {
        if (!cancelled) setCategories(Array.isArray(response.data) ? response.data : []);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      })
      .finally(() => {
        if (!cancelled) setCategoriesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadListing = useCallback(async () => {
    if (!listingId) return;
    setLoading(true);
    setLoadError(null);
    setNotFound(false);
    try {
      const response = await api.get<Listing>(`/seller/listings/${listingId}`);
      setListing(response.data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setNotFound(true);
      else setLoadError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [listingId]);

  useEffect(() => {
    if (!isEdit) return;
    void loadListing();
  }, [isEdit, loadListing, reloadKey]);

  // Prefill the form once per fetched listing.
  useEffect(() => {
    if (!listing) return;
    if (prefillKeyRef.current === listing.id) return;
    prefillKeyRef.current = listing.id;
    setValues({
      title: listing.title,
      description: listing.description,
      price: String(listing.price),
      categoryId: listing.categoryId,
      condition: listing.condition,
      location: listing.location,
    });
    setImages(listing.images ?? []);
    setErrors({});
    setFormError(null);
  }, [listing]);

  /* -------------------------------- Helpers -------------------------------- */

  const setField = <K extends keyof FormValues>(field: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
    setFormError(null);
  };

  const addImageUrl = () => {
    const value = imageUrl.trim();
    if (!value) return;
    if (images.length >= MAX_IMAGES) {
      setImageUrlError(`You can add up to ${MAX_IMAGES} photos. Remove one first.`);
      return;
    }
    if (!isValidImageUrl(value)) {
      setImageUrlError("Paste a valid image URL starting with http:// or https:// (or a site path like /images/item.jpg).");
      return;
    }
    if (images.includes(value)) {
      setImageUrlError("That photo has already been added.");
      return;
    }
    setImages((current) => [...current, value]);
    setImageUrl("");
    setImageUrlError(null);
    setErrors((current) => ({ ...current, images: undefined }));
  };

  const removeImage = (index: number) => {
    setImages((current) => current.filter((_, i) => i !== index));
  };

  const makeCover = (index: number) => {
    setImages((current) => {
      if (index <= 0 || index >= current.length) return current;
      const next = [...current];
      const [picked] = next.splice(index, 1);
      return [picked, ...next];
    });
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    setUploadError(null);

    let room = MAX_IMAGES - images.length;
    if (room <= 0) {
      setUploadError(`You already have ${MAX_IMAGES} photos. Remove one before uploading more.`);
      return;
    }

    const accepted = files.slice(0, room);
    if (files.length > room) {
      setUploadError(`Only ${room} more photo${room === 1 ? "" : "s"} can be added (max ${MAX_IMAGES}). Extra files were skipped.`);
    }

    setUploading(true);
    let added = 0;
    try {
      for (let index = 0; index < accepted.length; index += 1) {
        const file = accepted[index];
        setUploadProgress(`Uploading ${index + 1} of ${accepted.length}…`);
        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
          setUploadError(`“${file.name}” isn't a JPG, PNG or WebP image, so it was skipped.`);
          continue;
        }
        if (file.size > MAX_IMAGE_BYTES) {
          setUploadError(`“${file.name}” is larger than 5 MB, so it was skipped.`);
          continue;
        }
        try {
          const formData = new FormData();
          formData.append("file", file);
          const response = await api.post<{ url: string; publicId: string }>("/uploads/image", formData);
          const url = response.data?.url;
          if (url) {
            setImages((current) => (current.includes(url) || current.length >= MAX_IMAGES ? current : [...current, url]));
            setErrors((current) => ({ ...current, images: undefined }));
            added += 1;
          }
        } catch (err) {
          if (err instanceof ApiError && err.status === 503) {
            setUploadError(`${err.message} Paste image links below instead.`);
            break;
          }
          setUploadError(getErrorMessage(err));
          break;
        }
      }
      if (added > 0) toast.success(`${added} photo${added === 1 ? "" : "s"} uploaded.`);
    } finally {
      setUploading(false);
      setUploadProgress("");
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    const nextErrors = validate(values, images);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError("Please fix the highlighted fields before saving.");
      return;
    }

    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      images,
      price: Number(values.price.trim()),
      categoryId: values.categoryId,
      condition: values.condition,
      location: values.location.trim(),
    };

    setSubmitting(true);
    try {
      const response = isEdit
        ? await api.patch<Listing>(`/seller/listings/${listingId}`, payload)
        : await api.post<Listing>("/seller/listings", payload);
      toast.success(
        response.message ??
          (isEdit ? "Listing updated and sent back for admin review." : "Listing submitted for admin review."),
      );
      router.push("/dashboard/seller/listings");
    } catch (err) {
      const fields = foldErrors(getErrorFields(err));
      if (Object.keys(fields).length > 0) setErrors(fields);
      setFormError(getErrorMessage(err));
      if (err instanceof ApiError && err.status === 409) {
        setReloadKey((key) => key + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  /* --------------------------------- Render -------------------------------- */

  if (isEdit && loading && !listing) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading listing">
        <div className="skeleton h-10 w-56" />
        <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="skeleton h-[480px] rounded-2xl" />
          <div className="skeleton h-[420px] rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isEdit && notFound) {
    return (
      <div>
        <ErrorState
          title="Listing not found"
          message="This listing doesn't exist, was deleted, or belongs to another seller."
        />
        <div className="mt-5 flex justify-center">
          <ButtonLink href="/dashboard/seller/listings">Back to my listings</ButtonLink>
        </div>
      </div>
    );
  }

  if (isEdit && loadError && !listing) {
    return (
      <ErrorState
        title="We couldn't load this listing"
        message={loadError}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  const sold = listing?.status === "sold";
  const reserved = Boolean(listing?.isReserved) && listing?.status === "active";
  const locked = sold || reserved;
  const categoryMissing = Boolean(
    values.categoryId && !categoriesLoading && !categories.some((category) => category._id === values.categoryId),
  );

  if (isEdit && listing && sold) {
    return (
      <div>
        <BackLink />
        <PageHeading title="Edit listing" description="This listing can no longer be edited." />
        <div className="card p-6 sm:p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky">
            <LockKeyhole className="h-6 w-6" />
          </span>
          <h3 className="mt-4 font-display text-2xl font-medium text-ink">Sold listings are locked</h3>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            <strong className="font-bold text-ink">{listing.title}</strong> has been sold. Completed orders reference
            this listing, so its details can&apos;t be changed. You can still manage the order from your sales page or
            remove the listing from your dashboard.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <ButtonLink href="/dashboard/seller/sales">View sales</ButtonLink>
            <ButtonLink href="/dashboard/seller/listings" variant="outline">
              Back to my listings
            </ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <BackLink />
      <PageHeading
        title={isEdit ? "Edit listing" : "Create a listing"}
        description={
          isEdit
            ? "Update the details below. Saving sends the listing back to an admin for review."
            : "Add clear photos, honest details and a fair price. An admin reviews every listing before it goes live."
        }
      />

      {isEdit && listing?.status === "rejected" ? (
        <div className="mb-5 rounded-2xl border border-chili/25 bg-chili-100/60 p-4 sm:p-5">
          <p className="flex items-center gap-2 text-sm font-bold text-chili-600">
            <TriangleAlert className="h-4 w-4" /> An admin asked for changes
          </p>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink/80">
            {listing.rejectionReason || "Please review the title, description, photos and price, then resubmit."}
          </p>
          <p className="mt-1.5 text-[12.5px] text-muted">
            Fix the issues below and save. Your listing goes back into the moderation queue and becomes public once
            approved.
          </p>
        </div>
      ) : null}

      {isEdit && reserved ? (
        <Notice tone="warning" title="A buyer is checking out right now" className="mb-5">
          This listing is reserved
          {listing?.reservedUntil ? ` until ${new Date(listing.reservedUntil).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : ""}
          , so saving is locked until the reservation ends. You can still review the details below.
          <span className="mt-2 block">
            <Button variant="outline" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh listing status
            </Button>
          </span>
        </Notice>
      ) : null}

      {formError ? (
        <Notice tone="danger" className="mb-5" title="We couldn't save your listing">
          {formError}
        </Notice>
      ) : null}

      {!isEdit ? (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-forest/20 bg-forest-50/70 px-4 py-3 text-[12.5px] leading-relaxed text-forest-700">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong className="font-bold">Every listing is reviewed by a person.</strong> New listings start as
            “Under review” and go live once an admin approves them. You&apos;ll get a notification either way.
          </p>
        </div>
      ) : (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-marigold/30 bg-marigold-100/60 px-4 py-3 text-[12.5px] leading-relaxed text-[#6f4a04]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong className="font-bold">Edits go back through moderation.</strong> Saving any change resets this
            listing to “Under review” and removes its Featured status until an admin approves it again.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        {/* Main column */}
        <div className="min-w-0 space-y-5">
          <section className="card p-5 sm:p-6">
            <h3 className="font-display text-xl font-medium text-ink">Item details</h3>

            <Field
              label="Title"
              htmlFor="listing-title"
              error={errors.title}
              hint={`${values.title.trim().length}/120 · What is it? Include the brand or model if relevant.`}
              className="mt-4"
              required
            >
              <Input
                id="listing-title"
                value={values.title}
                onChange={(event) => setField("title", event.target.value)}
                placeholder="e.g. Fujifilm X-T30 Mirrorless Camera with 18-55mm Lens"
                maxLength={120}
                invalid={Boolean(errors.title)}
                disabled={submitting || locked}
              />
            </Field>

            <Field
              label="Description"
              htmlFor="listing-description"
              error={errors.description}
              hint={`${values.description.trim().length}/4000 · Minimum 20 characters. Be honest about wear, age, accessories and reason for selling.`}
              className="mt-4"
              required
            >
              <Textarea
                id="listing-description"
                rows={7}
                value={values.description}
                onChange={(event) => setField("description", event.target.value)}
                placeholder="Describe the item's condition, what's included, how long you've had it and anything a buyer should know before purchasing."
                maxLength={4000}
                invalid={Boolean(errors.description)}
                disabled={submitting || locked}
              />
            </Field>
          </section>

          <section className="card p-5 sm:p-6">
            <h3 className="font-display text-xl font-medium text-ink">Pricing &amp; classification</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field
                label="Price (BDT)"
                htmlFor="listing-price"
                error={errors.price}
                hint="Whole taka only · ৳1 to ৳1,00,00,000"
                required
              >
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-forest">
                    ৳
                  </span>
                  <Input
                    id="listing-price"
                    type="text"
                    inputMode="numeric"
                    value={values.price}
                    onChange={(event) => setField("price", event.target.value.replace(/[^\d]/g, ""))}
                    placeholder="e.g. 28500"
                    className="pl-8 tabular-nums"
                    invalid={Boolean(errors.price)}
                    disabled={submitting || locked}
                  />
                </div>
              </Field>

              <Field label="Category" htmlFor="listing-category" error={errors.categoryId} required>
                <Select
                  id="listing-category"
                  value={values.categoryId}
                  onChange={(event) => setField("categoryId", event.target.value)}
                  invalid={Boolean(errors.categoryId)}
                  disabled={submitting || locked || categoriesLoading}
                >
                  <option value="">{categoriesLoading ? "Loading categories…" : "Select a category"}</option>
                  {categoryMissing ? (
                    <option value={values.categoryId}>
                      {listing?.category?.name ?? "Current category"} (inactive — choose another)
                    </option>
                  ) : null}
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="Condition"
                htmlFor="listing-condition"
                error={errors.condition}
                hint={CONDITIONS.find((item) => item.value === values.condition)?.hint}
                required
              >
                <Select
                  id="listing-condition"
                  value={values.condition}
                  onChange={(event) => setField("condition", event.target.value as ListingCondition)}
                  invalid={Boolean(errors.condition)}
                  disabled={submitting || locked}
                >
                  {CONDITIONS.map((condition) => (
                    <option key={condition.value} value={condition.value}>
                      {condition.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="Location"
                htmlFor="listing-location"
                error={errors.location}
                hint="Pick a suggestion or type your area."
                required
              >
                <Input
                  id="listing-location"
                  list="listing-location-options"
                  value={values.location}
                  onChange={(event) => setField("location", event.target.value)}
                  placeholder="e.g. Dhanmondi, Dhaka"
                  maxLength={80}
                  invalid={Boolean(errors.location)}
                  disabled={submitting || locked}
                />
                <datalist id="listing-location-options">
                  {DHAKA_AREAS.map((area) => (
                    <option key={area} value={area} />
                  ))}
                </datalist>
              </Field>
            </div>
          </section>
        </div>

        {/* Side column */}
        <div className="min-w-0 space-y-5">
          <section className="card p-5 sm:p-6">
            <h3 className="font-display text-xl font-medium text-ink">Photos</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              Add 1–{MAX_IMAGES} photos. The first photo is the cover buyers see in search results.
            </p>

            {errors.images ? (
              <p role="alert" className="mt-3 rounded-xl border border-chili/25 bg-chili-100/60 px-3.5 py-2 text-[12.5px] font-semibold text-chili-600">
                {errors.images}
              </p>
            ) : null}

            {images.length > 0 ? (
              <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
                {images.map((image, index) => (
                  <li key={`${image}-${index}`} className="overflow-hidden rounded-xl border border-line bg-paper">
                    <div className="relative aspect-square bg-sand">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image} alt={`Listing photo ${index + 1}`} className="h-full w-full object-cover" />
                      {index === 0 ? (
                        <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-marigold px-2 py-0.5 text-[10px] font-bold text-ink shadow-sm">
                          <Star className="h-2.5 w-2.5" /> Cover
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        disabled={submitting || locked}
                        aria-label={`Remove photo ${index + 1}`}
                        className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-ink/75 text-white transition hover:bg-chili disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {index > 0 ? (
                      <button
                        type="button"
                        onClick={() => makeCover(index)}
                        disabled={submitting || locked}
                        className="w-full px-2 py-1.5 text-[11.5px] font-bold text-forest transition hover:bg-forest-50 disabled:opacity-50"
                      >
                        Make cover
                      </button>
                    ) : (
                      <p className="px-2 py-1.5 text-center text-[11.5px] font-semibold text-muted">Cover photo</p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={submitting || locked || uploading}
                className="mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-forest/30 bg-ivory/60 px-4 py-8 text-center transition hover:border-forest/50 hover:bg-forest-50/50 disabled:opacity-60"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                  <ImagePlus className="h-5 w-5" />
                </span>
                <span className="text-sm font-bold text-ink">Add your first photo</span>
                <span className="text-[12px] text-muted">Click to upload, or paste an image link below</span>
              </button>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                loading={uploading}
                disabled={submitting || locked || uploading || images.length >= MAX_IMAGES}
              >
                {!uploading ? <CloudUpload className="h-4 w-4" /> : null}
                {uploading ? uploadProgress || "Uploading…" : images.length > 0 ? "Upload more" : "Upload photos"}
              </Button>
              <span className="text-[12px] text-muted">
                {images.length}/{MAX_IMAGES} added · JPG, PNG, WebP up to 5 MB
              </span>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={handleFileChange}
            />

            {uploadError ? (
              <Notice tone="warning" className="mt-3">
                {uploadError}
              </Notice>
            ) : null}

            <div className="mt-4 border-t border-line pt-4">
              <label htmlFor="listing-image-url" className="mb-1.5 block text-[12px] font-bold text-ink/70">
                Or paste an image URL
              </label>
              <div className="flex gap-2">
                <Input
                  id="listing-image-url"
                  type="url"
                  inputMode="url"
                  value={imageUrl}
                  onChange={(event) => {
                    setImageUrl(event.target.value);
                    setImageUrlError(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addImageUrl();
                    }
                  }}
                  placeholder="https://images.unsplash.com/…"
                  maxLength={500}
                  invalid={Boolean(imageUrlError)}
                  disabled={submitting || locked}
                  className="h-10 text-[13px]"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={addImageUrl}
                  disabled={submitting || locked || !imageUrl.trim()}
                  className="h-10 shrink-0 px-4"
                >
                  <Upload className="h-4 w-4" /> Add
                </Button>
              </div>
              {imageUrlError ? (
                <p role="alert" className="mt-1.5 text-[12px] font-semibold text-chili-600">
                  {imageUrlError}
                </p>
              ) : (
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                  Works even when file uploads are unavailable. Use a direct link to a JPG, PNG or WebP image.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl bg-forest p-5 text-ivory">
            <h3 className="flex items-center gap-2 font-display text-xl font-medium">
              <CircleCheck className="h-5 w-5 text-marigold" /> Tips for a quick approval
            </h3>
            <ul className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-ivory/80">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-marigold" />
                Photograph the actual item in good light — no stock photos of things you don&apos;t have.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-marigold" />
                Mention scratches, missing parts or repairs honestly. Honest listings sell faster and avoid disputes.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-marigold" />
                Price fairly — check similar live listings in the same category.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-marigold" />
                Choose the right category so buyers browsing that section can find it.
              </li>
            </ul>
          </section>

          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
            <Button
              type="submit"
              size="lg"
              loading={submitting}
              disabled={submitting || uploading || locked}
              className="w-full"
            >
              {!submitting ? <Save className="h-[18px] w-[18px]" /> : null}
              {submitting
                ? isEdit
                  ? "Saving changes…"
                  : "Submitting listing…"
                : isEdit
                  ? "Save & resubmit for review"
                  : "Submit listing for review"}
            </Button>
            <ButtonLink href="/dashboard/seller/listings" variant="ghost" size="lg" className="w-full">
              <ArrowLeft className="h-4 w-4" /> Cancel
            </ButtonLink>
          </div>
        </div>
      </form>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/dashboard/seller/listings"
      className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-forest underline-offset-2 hover:underline"
    >
      <ArrowLeft className="h-4 w-4" /> Back to my listings
    </Link>
  );
}
