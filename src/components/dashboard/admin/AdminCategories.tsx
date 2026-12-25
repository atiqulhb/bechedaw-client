"use client";

import {
  Eye,
  EyeOff,
  FolderTree,
  ImageOff,
  Pencil,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { PageHeading } from "@/components/dashboard/ui";
import { useToast } from "@/components/providers";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { ApiError, api, getErrorMessage, getErrorFields } from "@/lib/api";
import { cn, formatNumber, isValidImageUrl } from "@/lib/format";
import type { Category } from "@/lib/types";

interface FormValues {
  name: string;
  description: string;
  image: string;
  isActive: boolean;
}

type FormErrors = Partial<Record<keyof FormValues | "form", string>>;

const EMPTY_FORM: FormValues = { name: "", description: "", image: "", isActive: true };

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  const name = values.name.trim();
  if (name.length < 2) errors.name = "Name must be at least 2 characters.";
  else if (name.length > 60) errors.name = "Keep the name under 60 characters.";

  const description = values.description.trim();
  if (description.length < 10) errors.description = "Describe the category in at least 10 characters.";
  else if (description.length > 500) errors.description = "Keep the description under 500 characters.";

  const image = values.image.trim();
  if (!image) errors.image = "Add a cover image URL.";
  else if (!isValidImageUrl(image)) errors.image = "Use an http(s) URL or a site path like /images/category.jpg.";

  return errors;
}

export function AdminCategories() {
  const toast = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<Category[]>("/admin/categories");
      setCategories(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const openCreate = () => {
    setEditing(null);
    setValues(EMPTY_FORM);
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setValues({
      name: category.name,
      description: category.description,
      image: category.image,
      isActive: category.isActive !== false,
    });
    setErrors({});
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setErrors({});
  };

  const setField = <K extends keyof FormValues>(field: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      name: values.name.trim(),
      description: values.description.trim(),
      image: values.image.trim(),
      isActive: values.isActive,
    };

    setSaving(true);
    try {
      const response = editing
        ? await api.patch<Category>(`/admin/categories/${editing._id}`, payload)
        : await api.post<Category>("/admin/categories", payload);
      toast.success(response.message ?? (editing ? "Category updated." : "Category created."));
      setFormOpen(false);
      setReloadKey((key) => key + 1);
    } catch (err) {
      const fields = getErrorFields(err) as FormErrors;
      if (Object.keys(fields).length > 0) setErrors(fields);
      else setErrors({ form: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting || deleteLoading) return;
    setDeleteLoading(true);
    try {
      const response = await api.delete<null>(`/admin/categories/${deleting._id}`);
      toast.success(response.message ?? "Category deleted.");
      setCategories((current) => current.filter((category) => category._id !== deleting._id));
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(null);
      setReloadKey((key) => key + 1);
    } finally {
      setDeleteLoading(false);
    }
  };

  const activeCount = categories.filter((category) => category.isActive !== false).length;
  const previewValid = isValidImageUrl(values.image.trim());

  return (
    <div>
      <PageHeading
        title="Categories"
        description="The sections buyers browse on the homepage and in Browse Listings. Deactivate a category to hide it from new listings while keeping existing ones intact."
        actions={
          <>
            <Button size="md" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add category
            </Button>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              aria-label="Refresh categories"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-paper text-forest transition hover:bg-forest-50"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </button>
          </>
        }
      />

      {error && categories.length > 0 ? (
        <div className="mb-4 rounded-2xl border border-chili/25 bg-chili-100/60 px-4 py-3 text-[13px] font-medium text-chili-600">
          {error}
        </div>
      ) : null}

      {loading && categories.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading categories">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="skeleton h-80 rounded-2xl" />
          ))}
        </div>
      ) : error && categories.length === 0 ? (
        <ErrorState
          title="We couldn't load categories"
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={<FolderTree className="h-7 w-7" />}
          title="No categories yet"
          description="Create your first category so sellers have somewhere to list their items. You need at least one active category before listings can go live."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add your first category
            </Button>
          }
        />
      ) : (
        <>
          <p className="mb-4 text-[13px] font-semibold text-muted">
            {formatNumber(categories.length)} {categories.length === 1 ? "category" : "categories"} ·{" "}
            {formatNumber(activeCount)} active · {formatNumber(categories.length - activeCount)} hidden
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {categories.map((category) => (
              <CategoryCard
                key={category._id}
                category={category}
                onEdit={() => openEdit(category)}
                onDelete={() => setDeleting(category)}
              />
            ))}
          </div>
        </>
      )}

      {/* Create / edit modal */}
      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? "Edit category" : "Add a category"}
        description={
          editing
            ? "Update the name, description, cover image or visibility. Existing listings keep pointing to this category."
            : "Categories group listings on the homepage and Browse Listings page. The URL slug is generated from the name."
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={closeForm}
              disabled={saving}
              className="inline-flex h-11 items-center justify-center rounded-full border border-forest/20 px-5 text-sm font-semibold text-forest transition hover:bg-forest-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="category-form"
              disabled={saving}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-ivory transition hover:bg-forest-700 disabled:opacity-60"
            >
              {saving ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-ivory border-t-transparent" />
              ) : editing ? (
                <Pencil className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {saving ? "Saving…" : editing ? "Save changes" : "Create category"}
            </button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          {errors.form ? (
            <div className="rounded-2xl border border-chili/25 bg-chili-100/70 px-4 py-3 text-sm text-chili-600">
              {errors.form}
            </div>
          ) : null}

          <Field
            label="Name"
            htmlFor="category-name"
            error={errors.name}
            hint={`${values.name.trim().length}/60 · Shown in navigation, filters and listing cards.`}
            required
          >
            <Input
              id="category-name"
              value={values.name}
              onChange={(event) => setField("name", event.target.value)}
              placeholder="e.g. Home & Living"
              maxLength={60}
              invalid={Boolean(errors.name)}
              disabled={saving}
            />
          </Field>

          <Field
            label="Description"
            htmlFor="category-description"
            error={errors.description}
            hint={`${values.description.trim().length}/500 · Minimum 10 characters. Appears on the category page header.`}
            required
          >
            <Textarea
              id="category-description"
              rows={3}
              value={values.description}
              onChange={(event) => setField("description", event.target.value)}
              placeholder="Furniture, kitchenware, decor and other pre-loved things that make a house feel like home."
              maxLength={500}
              invalid={Boolean(errors.description)}
              disabled={saving}
            />
          </Field>

          <Field
            label="Cover image URL"
            htmlFor="category-image"
            error={errors.image}
            hint="A direct https:// link to a JPG, PNG or WebP image, or a site path like /images/categories/books.jpg."
            required
          >
            <Input
              id="category-image"
              type="url"
              inputMode="url"
              value={values.image}
              onChange={(event) => setField("image", event.target.value)}
              placeholder="https://images.unsplash.com/…"
              maxLength={500}
              invalid={Boolean(errors.image)}
              disabled={saving}
            />
          </Field>

          <div className="flex items-center gap-3 rounded-2xl border border-line bg-ivory/60 p-3.5">
            <span className="block h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-sand">
              {previewValid ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={values.image.trim()} alt="Category cover preview" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full items-center justify-center text-muted">
                  <ImageOff className="h-5 w-5" />
                </span>
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-ink">Cover preview</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                {previewValid
                  ? "This image appears on the category card and category page header."
                  : "Paste a valid image URL to see a preview here."}
              </p>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-paper p-3.5">
            <input
              type="checkbox"
              checked={values.isActive}
              onChange={(event) => setField("isActive", event.target.checked)}
              disabled={saving}
              className="mt-0.5 h-4 w-4 accent-[var(--color-forest)]"
            />
            <span>
              <span className="block text-sm font-bold text-ink">Active — visible to buyers and sellers</span>
              <span className="mt-0.5 block text-[12.5px] leading-relaxed text-muted">
                Inactive categories are hidden from public browsing and can&apos;t be picked for new listings. Existing
                listings in an inactive category stay live and still show the category name.
              </span>
            </span>
          </label>
        </form>
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this category?"
        description={
          deleting && (deleting.listingCount ?? 0) > 0
            ? `This category still has ${deleting.listingCount} listing(s) attached, so the server will refuse to delete it. Reassign or remove those listings first — or edit the category and mark it inactive instead.`
            : "The category is removed permanently and disappears from the homepage, filters and seller forms. This can't be undone."
        }
        confirmLabel={deleteLoading ? "Deleting…" : "Yes, delete category"}
        cancelLabel="Keep category"
        tone="danger"
        loading={deleteLoading}
        onConfirm={handleDelete}
        onClose={() => {
          if (!deleteLoading) setDeleting(null);
        }}
      >
        {deleting ? (
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-ivory/60 p-3">
            <span className="block h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-sand">
              {deleting.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={deleting.image} alt="" className="h-full w-full object-cover" />
              ) : null}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-medium text-ink">{deleting.name}</p>
              <p className="text-[12.5px] text-muted">
                /{deleting.slug} · {formatNumber(deleting.listingCount ?? 0)} listings
              </p>
            </div>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

function CategoryCard({
  category,
  onEdit,
  onDelete,
}: {
  category: Category;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const active = category.isActive !== false;
  const count = category.listingCount ?? 0;
  const hasListings = count > 0;

  return (
    <article className={cn("card flex flex-col overflow-hidden", !active && "bg-ivory/70")}>
      <div className="relative h-36 overflow-hidden bg-sand">
        {category.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={category.image}
            alt={category.name}
            className={cn("h-full w-full object-cover", !active && "opacity-60 grayscale")}
            loading="lazy"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-muted">
            <Tag className="h-7 w-7" />
          </span>
        )}
        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-paper/95 px-2.5 py-0.5 text-[11px] font-bold text-ink shadow-paper backdrop-blur-sm">
          {active ? <Eye className="h-3 w-3 text-forest-600" /> : <EyeOff className="h-3 w-3 text-chili" />}
          {active ? "Active" : "Hidden"}
        </span>
        <span className="absolute right-2.5 top-2.5 rounded-full bg-ink/80 px-2.5 py-0.5 text-[11px] font-bold text-ivory backdrop-blur-sm">
          {formatNumber(count)} {count === 1 ? "listing" : "listings"}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-xl font-medium leading-snug text-ink">{category.name}</h3>
          <Badge tone={active ? "forest" : "neutral"}>{active ? "Active" : "Inactive"}</Badge>
        </div>
        <p className="mt-0.5 font-mono text-[11px] text-muted">/categories/{category.slug}</p>
        <p className="mt-2 line-clamp-3 flex-1 text-[13px] leading-relaxed text-muted">{category.description}</p>

        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil className="h-3.5 w-3.5" /> Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onDelete}
            className="text-chili hover:bg-chili-100/60"
            title={hasListings ? "Categories with listings can't be deleted" : undefined}
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </Button>
          {hasListings ? (
            <span className="ml-auto text-[11.5px] font-semibold text-muted">Has listings</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
