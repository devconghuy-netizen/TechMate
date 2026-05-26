"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  getMyProducts,
  getProductById,
  deleteProduct,
  updateProduct,
  calcDiscountedPrice,
  uploadProductImage,
  deleteProductImage,
  setPrimaryImage,
} from "../../../lib/products";
import { getCategories } from "../../../lib/categories";
import { apiFetch } from "../../../lib/api";
import type { Product, ProductImage, ProductListResponse, Category } from "../../../types/product";
import { requireAuth } from "../../../lib/requireAuth";
import { SkeletonProductGrid } from "../../../components/Skeleton";
import { EmptyState } from "../../../components/EmptyState";
import { useLanguage } from "../../../contexts/LanguageContext";

// ── Discount inline panel ─────────────────────────────────────────────────────

function DiscountEditPanel({
  product,
  onSave,
  onClose,
}: {
  product: Product;
  onSave: (p: Product) => void;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const [percent, setPercent] = useState(String(product.discountPercent ?? ""));
  const [condition, setCondition] = useState(product.discountCondition ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSave() {
    setError("");
    setLoading(true);
    try {
      const updated = await updateProduct(product.id, {
        discountPercent: percent ? Number(percent) : null,
        discountCondition: condition.trim() || null,
      });
      onSave(updated);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.common.failed);
    } finally {
      setLoading(false);
    }
  }

  const previewPrice =
    percent && Number(percent) > 0
      ? Math.round(Number(product.price) * (1 - Number(percent) / 100))
      : null;

  return (
    <div className="border-t bg-orange-50 px-4 py-3 space-y-2">
      <p className="text-xs font-semibold text-orange-700">{t.products.editDiscount}</p>
      <div className="flex gap-2">
        <div className="w-24">
          <input
            type="number"
            min="0"
            max="100"
            placeholder={t.products.discountPercent}
            className="w-full rounded-lg border px-3 py-2 text-sm"
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
          />
        </div>
        <input
          placeholder={t.products.discountConditionOptional}
          className="flex-1 rounded-lg border px-3 py-2 text-sm"
          value={condition}
          onChange={(e) => setCondition(e.target.value)}
        />
      </div>
      {previewPrice !== null && (
        <p className="text-xs text-orange-600">
          {t.products.priceAfterDiscount}:{" "}
          <span className="font-semibold">
            {previewPrice.toLocaleString("vi-VN")} {product.currency}
          </span>
        </p>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100"
        >
          {t.common.cancel}
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={loading}
          className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
        >
          {loading ? t.products.saving : t.common.save}
        </button>
      </div>
    </div>
  );
}

// ── Image inline panel ────────────────────────────────────────────────────────

function ImageEditPanel({
  product,
  onUpdate,
  onClose,
}: {
  product: Product;
  onUpdate: (images: ProductImage[]) => void;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const [images, setImages] = useState<ProductImage[]>(
    [...(product.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
  );
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError("");
    setUploading(true);
    try {
      const uploaded: ProductImage[] = [];
      for (const file of Array.from(files)) {
        const img = await uploadProductImage(product.id, file);
        uploaded.push(img);
      }
      const next = [...images, ...uploaded];
      setImages(next);
      onUpdate(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.common.failed);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(imageId: string) {
    setError("");
    try {
      await deleteProductImage(product.id, imageId);
      const next = images.filter((i) => i.id !== imageId);
      setImages(next);
      onUpdate(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.common.failed);
    }
  }

  async function handleSetPrimary(imageId: string) {
    setError("");
    try {
      await setPrimaryImage(product.id, imageId);
      const next = images.map((i) => ({ ...i, isPrimary: i.id === imageId }));
      setImages(next);
      onUpdate(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.common.failed);
    }
  }

  return (
    <div className="border-t bg-blue-50 px-4 py-3 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-blue-700">{t.products.manageImages}</p>
        <button type="button" onClick={onClose} className="text-xs text-gray-400 hover:text-gray-600">
          {t.common.close}
        </button>
      </div>

      {images.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {images.map((img) => (
            <div key={img.id} className="relative">
              <img
                src={img.imageUrl}
                alt="product"
                className={`h-16 w-16 rounded-lg object-cover border-2 ${img.isPrimary ? "border-blue-500" : "border-transparent"}`}
              />
              {img.isPrimary && (
                <span className="absolute left-0 top-0 rounded-br rounded-tl bg-blue-500 px-1 text-[10px] font-bold text-white">
                  {t.products.main}
                </span>
              )}
              <div className="absolute bottom-0 left-0 right-0 flex justify-between rounded-b-lg bg-black/50 px-1 py-0.5">
                {!img.isPrimary && (
                  <button
                    type="button"
                    onClick={() => handleSetPrimary(img.id)}
                    className="text-[10px] text-yellow-300 hover:text-yellow-100"
                    title={t.products.main}
                  >
                    ★
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(img.id)}
                  className="ml-auto text-[10px] text-red-300 hover:text-red-100"
                  title={t.common.delete}
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-gray-400">{t.products.noImages}</p>
      )}

      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-blue-300 px-3 py-2 text-xs font-medium text-blue-600 hover:bg-blue-100 transition">
        {uploading ? t.products.uploading : t.products.addImages}
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          disabled={uploading}
          onChange={(e) => handleUpload(e.target.files)}
        />
      </label>

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

// ── Create / Edit product form panel ─────────────────────────────────────────

type FormFields = {
  title: string;
  description: string;
  price: string;
  currency: string;
  condition: string;
  brand: string;
  modelName: string;
  location: string;
  categoryId: string;
  discountPercent: string;
  discountCondition: string;
  cpu: string;
  ram: string;
  storage: string;
  gpu: string;
  screen: string;
  battery: string;
  operatingSystem: string;
};

const EMPTY_FORM: FormFields = {
  title: "",
  description: "",
  price: "",
  currency: "VND",
  condition: "used",
  brand: "",
  modelName: "",
  location: "",
  categoryId: "",
  discountPercent: "",
  discountCondition: "",
  cpu: "",
  ram: "",
  storage: "",
  gpu: "",
  screen: "",
  battery: "",
  operatingSystem: "",
};

function productToForm(p: Product): FormFields {
  return {
    title: p.title ?? "",
    description: p.description ?? "",
    price: String(p.price ?? ""),
    currency: p.currency ?? "VND",
    condition: p.condition ?? "used",
    brand: p.brand ?? "",
    modelName: p.modelName ?? "",
    location: p.location ?? "",
    categoryId: p.category?.id ?? "",
    discountPercent: p.discountPercent != null ? String(p.discountPercent) : "",
    discountCondition: p.discountCondition ?? "",
    cpu: p.techSpecs?.cpu ?? "",
    ram: p.techSpecs?.ram ?? "",
    storage: p.techSpecs?.storage ?? "",
    gpu: p.techSpecs?.gpu ?? "",
    screen: p.techSpecs?.screen ?? "",
    battery: p.techSpecs?.battery ?? "",
    operatingSystem: p.techSpecs?.operatingSystem ?? "",
  };
}

function ProductFormPanel({
  mode,
  initialProduct,
  categories,
  onClose,
  onSuccess,
}: {
  mode: "create" | "edit";
  initialProduct?: Product;
  categories: Category[];
  onClose: () => void;
  onSuccess: (product: Product) => void;
}) {
  const { t } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState<FormFields>(
    mode === "edit" && initialProduct ? productToForm(initialProduct) : EMPTY_FORM,
  );
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const techSpecFields: [keyof FormFields, string][] = [
    ["cpu", t.products.cpu],
    ["ram", t.products.ram],
    ["storage", t.products.storage],
    ["gpu", t.products.gpu],
    ["screen", t.products.screen],
    ["battery", t.products.battery],
    ["operatingSystem", t.products.os],
  ];

  useEffect(() => {
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const selectedCategory = categories.find((c) => c.id === form.categoryId);

  function updateField(name: keyof FormFields, value: string) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = {
        title: form.title,
        description: form.description || undefined,
        price: Number(form.price),
        currency: form.currency,
        condition: form.condition as "new" | "used" | "like_new",
        brand: form.brand || undefined,
        modelName: form.modelName || undefined,
        location: form.location || undefined,
        categoryId: form.categoryId,
        discountPercent: form.discountPercent ? Number(form.discountPercent) : (mode === "edit" ? null : undefined),
        discountCondition: form.discountCondition.trim() || (mode === "edit" ? null : undefined),
        techSpecs: {
          categoryType: selectedCategory?.type ?? "laptop",
          cpu: form.cpu || undefined,
          ram: form.ram || undefined,
          storage: form.storage || undefined,
          gpu: form.gpu || undefined,
          screen: form.screen || undefined,
          battery: form.battery || undefined,
          operatingSystem: form.operatingSystem || undefined,
        },
      };

      let result: Product;
      if (mode === "create") {
        result = await apiFetch<Product>("/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        for (const file of imageFiles) {
          await uploadProductImage(result.id, file);
        }
      } else {
        result = await updateProduct(initialProduct!.id, payload);
      }
      onSuccess(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.failed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div ref={panelRef} className="mt-6 rounded-2xl bg-white shadow-lg overflow-hidden border-2 border-blue-200">
      {/* Header */}
      <div className="flex items-center justify-between bg-blue-600 px-6 py-4">
        <div>
          <h2 className="text-lg font-bold text-white">
            {mode === "create" ? t.products.postNew : t.products.editProduct}
          </h2>
          <p className="text-sm text-blue-200">
            {mode === "create" ? t.products.fillInfo : initialProduct?.title}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full w-8 h-8 flex items-center justify-center text-white hover:bg-blue-700 text-lg"
        >
          ✕
        </button>
      </div>

      <div className="p-6">
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Image upload — create only */}
          {mode === "create" && (
            <div>
              <label className="mb-2 block font-semibold text-sm text-gray-700">
                {t.products.productImages}
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-5 hover:border-blue-400 hover:bg-blue-50 transition">
                <span className="text-2xl">📷</span>
                <span className="mt-1 text-sm font-medium text-gray-600">{t.products.clickToSelect}</span>
                <span className="text-xs text-gray-400">JPEG, PNG, WEBP</span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    setImageFiles((prev) => [...prev, ...Array.from(e.target.files ?? [])]);
                    e.target.value = "";
                  }}
                />
              </label>
              {imageFiles.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-3">
                  {imageFiles.map((file, idx) => (
                    <div key={idx} className="relative">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        className="h-20 w-20 rounded-lg object-cover border"
                      />
                      {idx === 0 && (
                        <span className="absolute left-0 top-0 rounded-br rounded-tl bg-blue-500 px-1 py-0.5 text-[10px] font-bold text-white">
                          {t.products.main}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setImageFiles((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white text-xs hover:bg-red-600"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Basic info */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <input
              className="rounded-lg border px-4 py-3"
              placeholder={t.products.nameRequired}
              value={form.title}
              onChange={(e) => updateField("title", e.target.value)}
              required
            />
            <div className="flex gap-2">
              <input
                className="flex-1 rounded-lg border px-4 py-3"
                placeholder={t.products.priceRequired}
                type="number"
                min="0"
                value={form.price}
                onChange={(e) => updateField("price", e.target.value)}
                required
              />
              <input
                className="w-20 rounded-lg border px-3 py-3 text-center"
                value={form.currency}
                onChange={(e) => updateField("currency", e.target.value)}
              />
            </div>
          </div>

          <textarea
            className="w-full rounded-lg border px-4 py-3"
            placeholder={t.products.description}
            rows={3}
            value={form.description}
            onChange={(e) => updateField("description", e.target.value)}
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <select
              className="rounded-lg border px-4 py-3"
              value={form.condition}
              onChange={(e) => updateField("condition", e.target.value)}
            >
              <option value="new">{t.products.conditionNew}</option>
              <option value="like_new">{t.products.conditionLikeNew}</option>
              <option value="used">{t.products.conditionUsed}</option>
            </select>
            <input
              className="rounded-lg border px-4 py-3"
              placeholder={t.products.brand}
              value={form.brand}
              onChange={(e) => updateField("brand", e.target.value)}
            />
            <input
              className="rounded-lg border px-4 py-3"
              placeholder={t.products.modelName}
              value={form.modelName}
              onChange={(e) => updateField("modelName", e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <input
              className="rounded-lg border px-4 py-3"
              placeholder={t.products.location}
              value={form.location}
              onChange={(e) => updateField("location", e.target.value)}
            />
            <select
              className="rounded-lg border px-4 py-3"
              value={form.categoryId}
              onChange={(e) => updateField("categoryId", e.target.value)}
              required
            >
              <option value="">{t.products.selectCategory}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Discount */}
          <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 space-y-2">
            <h3 className="text-sm font-semibold text-orange-700">{t.products.promotionOptional}</h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <input
                  className="w-full rounded-lg border px-4 py-2.5 text-sm"
                  type="number"
                  min="0"
                  max="100"
                  placeholder={t.products.discountPercent}
                  value={form.discountPercent}
                  onChange={(e) => updateField("discountPercent", e.target.value)}
                />
                {form.price && form.discountPercent && Number(form.discountPercent) > 0 && (
                  <p className="mt-1 text-xs text-orange-600">
                    {t.products.priceAfterDiscount}:{" "}
                    <span className="font-semibold">
                      {Math.round(
                        Number(form.price) * (1 - Number(form.discountPercent) / 100),
                      ).toLocaleString("vi-VN")}{" "}
                      {form.currency}
                    </span>
                  </p>
                )}
              </div>
              <input
                className="rounded-lg border px-4 py-2.5 text-sm"
                placeholder={t.products.discountCondition}
                value={form.discountCondition}
                onChange={(e) => updateField("discountCondition", e.target.value)}
              />
            </div>
          </div>

          {/* Tech specs */}
          <div>
            <h3 className="mb-3 text-sm font-semibold text-gray-700">
              {t.products.techSpecs}{" "}
              <span className="font-normal text-gray-400">{t.products.techSpecsOptional}</span>
            </h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {techSpecFields.map(([name, label]) => (
                <input
                  key={name}
                  className="rounded-lg border px-4 py-2.5 text-sm"
                  placeholder={label}
                  value={form[name]}
                  onChange={(e) => updateField(name, e.target.value)}
                />
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border px-4 py-3 font-semibold text-gray-700 hover:bg-gray-50"
            >
              {t.common.cancel}
            </button>
            <button
              disabled={loading}
              className="flex-1 rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {loading
                ? mode === "create"
                  ? t.products.creating
                  : t.products.saving
                : mode === "create"
                  ? t.products.postNew
                  : t.products.saveChanges}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getStatusClass(status?: string) {
  if (status === "active") return "bg-green-100 text-green-700";
  if (status === "pending") return "bg-yellow-100 text-yellow-700";
  if (status === "hidden") return "bg-gray-200 text-gray-700";
  if (status === "rejected") return "bg-red-100 text-red-700";
  if (status === "sold") return "bg-blue-100 text-blue-700";
  return "bg-gray-100 text-gray-600";
}

// ── Main page ─────────────────────────────────────────────────────────────────

type FormMode =
  | { type: "create" }
  | { type: "edit"; product: Product }
  | null;

export default function MyProductsPage() {
  const { t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<ProductListResponse["meta"] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formMode, setFormMode] = useState<FormMode>(null);
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [discountOpenId, setDiscountOpenId] = useState<string | null>(null);
  const [imageOpenId, setImageOpenId] = useState<string | null>(null);

  const statusLabel: Record<string, string> = {
    active: t.products.statusActive,
    pending: t.products.statusPending,
    hidden: t.products.statusHidden,
    rejected: t.products.statusRejected,
    sold: t.products.statusSold,
  };

  async function fetchData(currentPage = page) {
    try {
      setError("");
      setLoading(true);
      const res = await getMyProducts(`?page=${currentPage}&limit=10`);
      setProducts(res.data);
      setMeta(res.meta);
    } catch (err) {
      setProducts([]);
      setError(err instanceof Error ? err.message : t.common.error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!requireAuth()) return;
    getCategories().then(setCategories).catch(() => {});
    fetchData(page);
  }, [page]);

  async function handleDelete(p: Product) {
    if (!window.confirm(`${t.common.delete} "${p.title}"? ${t.products.cannotUndo}`)) return;
    setDeletingId(p.id);
    try {
      await deleteProduct(p.id);
      setProducts((prev) => prev.filter((x) => x.id !== p.id));
    } catch (err) {
      alert(err instanceof Error ? err.message : t.common.failed);
    } finally {
      setDeletingId(null);
    }
  }

  async function handleOpenEdit(p: Product) {
    setLoadingEditId(p.id);
    try {
      const full = await getProductById(p.id);
      setFormMode({ type: "edit", product: full });
      setDiscountOpenId(null);
      setImageOpenId(null);
    } catch {
      alert(t.products.cannotLoadProduct);
    } finally {
      setLoadingEditId(null);
    }
  }

  function handleOpenCreate() {
    setFormMode({ type: "create" });
    setDiscountOpenId(null);
    setImageOpenId(null);
  }

  function handleFormSuccess(result: Product) {
    if (formMode?.type === "create") {
      setPage(1);
      fetchData(1);
    } else {
      setProducts((prev) =>
        prev.map((p) => (p.id === result.id ? { ...p, ...result } : p)),
      );
    }
    setFormMode(null);
  }

  if (loading && products.length === 0) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-6xl">
          <div className="h-9 w-48 animate-pulse rounded bg-gray-300" />
          <div className="mt-6">
            <SkeletonProductGrid count={6} />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-6xl">
        {/* HEADER */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">{t.products.myProducts}</h1>
            <p className="mt-1 text-gray-500">{t.products.manageDesc}</p>
          </div>

          <div className="flex gap-3">
            <Link
              href="/products"
              className="rounded-lg bg-white px-4 py-2 font-semibold text-gray-700 shadow hover:bg-gray-50"
            >
              {t.products.title}
            </Link>

            <button
              type="button"
              onClick={handleOpenCreate}
              className={`rounded-lg px-4 py-2 font-semibold text-white shadow transition ${
                formMode?.type === "create"
                  ? "bg-blue-800"
                  : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {t.products.postNew}
            </button>
          </div>
        </div>

        {/* FORM PANEL (create or edit) */}
        {formMode && (
          <ProductFormPanel
            key={formMode.type === "edit" ? formMode.product.id : "create"}
            mode={formMode.type}
            initialProduct={formMode.type === "edit" ? formMode.product : undefined}
            categories={categories}
            onClose={() => setFormMode(null)}
            onSuccess={handleFormSuccess}
          />
        )}

        {/* ERROR */}
        {error && (
          <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-600">
            {error}. {t.products.pleasLoginAgain}
          </div>
        )}

        {/* EMPTY */}
        {!error && products.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              icon="📦"
              title={t.products.noProductsYet}
              description={t.products.noProductsDescription}
              action={{
                label: t.products.postFirstLabel,
                onClick: handleOpenCreate,
              }}
            />
          </div>
        ) : (
          <>
            {/* GRID */}
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              {products.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-xl bg-white shadow transition overflow-hidden ${
                    formMode?.type === "edit" && formMode.product.id === p.id
                      ? "ring-2 ring-blue-400"
                      : "hover:-translate-y-1 hover:shadow-lg"
                  }`}
                >
                  <Link href={`/products/${p.id}`} className="block p-4">
                    {p.images?.[0]?.imageUrl ? (
                      <img
                        src={p.images[0].imageUrl}
                        alt={p.title}
                        className="h-48 w-full rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-48 w-full items-center justify-center rounded-lg bg-gray-200 text-gray-400">
                        {t.common.noImage}
                      </div>
                    )}

                    <div className="mt-4 flex items-start justify-between gap-3">
                      <h2 className="text-lg font-semibold">{p.title}</h2>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(p.status)}`}
                      >
                        {p.status ? (statusLabel[p.status] ?? p.status) : ""}
                      </span>
                    </div>

                    <p className="mt-1 text-gray-500">{p.brand}</p>

                    {(() => {
                      const discounted = calcDiscountedPrice(
                        Number(p.price),
                        p.discountPercent,
                      );
                      return discounted ? (
                        <div className="mt-2">
                          <p className="font-bold text-blue-600">
                            {discounted.toLocaleString("vi-VN")} {p.currency}
                          </p>
                          <p className="text-sm text-gray-400 line-through">
                            {Number(p.price).toLocaleString("vi-VN")} {p.currency}
                          </p>
                          <span className="inline-block rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-600">
                            -{p.discountPercent}%
                          </span>
                        </div>
                      ) : (
                        <p className="mt-2 font-bold text-blue-600">
                          {Number(p.price).toLocaleString("vi-VN")} {p.currency}
                        </p>
                      );
                    })()}

                    <p className="text-sm text-gray-400">{p.condition}</p>
                  </Link>

                  {/* Action bar */}
                  <div className="flex gap-2 border-t px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(p)}
                      disabled={loadingEditId === p.id}
                      className="flex-1 rounded-lg bg-gray-100 px-3 py-2 text-center text-sm font-semibold text-gray-700 hover:bg-gray-200 disabled:opacity-50"
                    >
                      {loadingEditId === p.id ? "..." : t.products.edit}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setImageOpenId(imageOpenId === p.id ? null : p.id);
                        setDiscountOpenId(null);
                      }}
                      className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                        imageOpenId === p.id
                          ? "bg-blue-200 text-blue-800"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                      title={t.products.manageImages}
                    >
                      📷
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDiscountOpenId(discountOpenId === p.id ? null : p.id);
                        setImageOpenId(null);
                      }}
                      className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                        p.discountPercent
                          ? "bg-orange-100 text-orange-700 hover:bg-orange-200"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                      title={t.products.editDiscount}
                    >
                      %
                    </button>
                    <button
                      onClick={() => handleDelete(p)}
                      disabled={deletingId === p.id}
                      className="flex-1 rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-200 disabled:opacity-50"
                    >
                      {deletingId === p.id ? t.products.deleting : t.products.delete}
                    </button>
                  </div>

                  {imageOpenId === p.id && (
                    <ImageEditPanel
                      product={p}
                      onUpdate={(imgs) =>
                        setProducts((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, images: imgs } : x)),
                        )
                      }
                      onClose={() => setImageOpenId(null)}
                    />
                  )}

                  {discountOpenId === p.id && (
                    <DiscountEditPanel
                      product={p}
                      onSave={(updated) => {
                        setProducts((prev) =>
                          prev.map((x) => (x.id === updated.id ? updated : x)),
                        );
                        setDiscountOpenId(null);
                      }}
                      onClose={() => setDiscountOpenId(null)}
                    />
                  )}
                </div>
              ))}
            </div>

            {/* PAGINATION */}
            {meta && (
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg bg-white px-4 py-2 font-semibold shadow disabled:opacity-50"
                >
                  {t.products.previous}
                </button>
                <span className="font-semibold">
                  {t.products.page} {meta.page} / {meta.totalPages}
                </span>
                <button
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg bg-white px-4 py-2 font-semibold shadow disabled:opacity-50"
                >
                  {t.products.next}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
