"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  getProductById,
  updateProduct,
  uploadProductImage,
  deleteProductImage,
  setPrimaryImage,
} from "../../../../lib/products";
import { getCategories } from "../../../../lib/categories";
import type { Product, ProductImage, Category } from "../../../../types/product";
import { requireAuth } from "../../../../lib/requireAuth";

export default function EditProductPage() {
  const { id } = useParams();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);

  // Image state – managed independently from the form
  const [images, setImages] = useState<ProductImage[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [imageError, setImageError] = useState("");

  const [form, setForm] = useState({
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
  });

  useEffect(() => {
    if (!requireAuth()) return;

    async function loadData() {
      try {
        const [product, cats] = await Promise.all([
          getProductById(id as string),
          getCategories().catch(() => [] as Category[]),
        ]);

        setCategories(cats);
        setImages(
          [...(product.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
        );

        setForm({
          title: product.title ?? "",
          description: product.description ?? "",
          price: product.price ?? "",
          currency: product.currency ?? "VND",
          condition: product.condition ?? "used",
          brand: product.brand ?? "",
          modelName: product.modelName ?? "",
          location: product.location ?? "",
          categoryId: product.category?.id ?? "",
          discountPercent: product.discountPercent != null ? String(product.discountPercent) : "",
          discountCondition: product.discountCondition ?? "",
          cpu: product.techSpecs?.cpu ?? "",
          ram: product.techSpecs?.ram ?? "",
          storage: product.techSpecs?.storage ?? "",
          gpu: product.techSpecs?.gpu ?? "",
          screen: product.techSpecs?.screen ?? "",
          battery: product.techSpecs?.battery ?? "",
          operatingSystem: product.techSpecs?.operatingSystem ?? "",
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load product");
      } finally {
        setPageLoading(false);
      }
    }

    if (id) loadData();
  }, [id]);

  const selectedCategory = categories.find((c) => c.id === form.categoryId);

  function updateField(name: string, value: string) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  // ── Image actions (immediate, not tied to form submit) ──────────────────────

  async function handleDeleteImage(imageId: string) {
    if (!window.confirm("Delete this image?")) return;
    setImageError("");
    try {
      await deleteProductImage(id as string, imageId);
      setImages((prev) => prev.filter((img) => img.id !== imageId));
    } catch (err) {
      setImageError(err instanceof Error ? err.message : "Delete image failed");
    }
  }

  async function handleSetPrimary(imageId: string) {
    setImageError("");
    try {
      await setPrimaryImage(id as string, imageId);
      setImages((prev) =>
        prev.map((img) => ({ ...img, isPrimary: img.id === imageId })),
      );
    } catch (err) {
      setImageError(err instanceof Error ? err.message : "Set primary failed");
    }
  }

  async function handleUploadImages() {
    if (newFiles.length === 0) return;
    setImageError("");
    setUploadLoading(true);
    try {
      for (const file of newFiles) {
        const uploaded = await uploadProductImage(id as string, file);
        setImages((prev) => [...prev, uploaded]);
      }
      setNewFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      setImageError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadLoading(false);
    }
  }

  // ── Form submit ─────────────────────────────────────────────────────────────

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await updateProduct(id as string, {
        title: form.title,
        description: form.description,
        price: Number(form.price),
        currency: form.currency,
        condition: form.condition as "new" | "used" | "like_new",
        brand: form.brand,
        modelName: form.modelName,
        location: form.location,
        categoryId: form.categoryId,
        discountPercent: form.discountPercent ? Number(form.discountPercent) : null,
        discountCondition: form.discountCondition.trim() || null,
        techSpecs: {
          categoryType: selectedCategory?.type ?? "laptop",
          cpu: form.cpu,
          ram: form.ram,
          storage: form.storage,
          gpu: form.gpu,
          screen: form.screen,
          battery: form.battery,
          operatingSystem: form.operatingSystem,
        },
      });
      router.push("/products/my");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update product failed");
    } finally {
      setLoading(false);
    }
  }

  if (pageLoading) {
    return (
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-3xl">
          <div className="h-9 w-48 animate-pulse rounded bg-gray-300" />
          <div className="mt-6 space-y-4 rounded-2xl bg-white p-8 shadow">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-1">
                <div className="h-4 w-28 animate-pulse rounded bg-gray-200" />
                <div className="h-10 w-full animate-pulse rounded-lg bg-gray-100" />
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-3xl rounded-2xl bg-white p-8 shadow">
        <h1 className="text-3xl font-bold">Edit Product</h1>
        <p className="mt-2 text-gray-500">Update your product information</p>

        {/* ── Image management ─────────────────────────────────────────────── */}
        <div className="mt-6">
          <h2 className="text-xl font-semibold">Product Images</h2>

          {imageError && (
            <p className="mt-2 text-sm text-red-600">{imageError}</p>
          )}

          {images.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-3">
              {images.map((img) => (
                <div key={img.id} className="relative">
                  <img
                    src={img.imageUrl}
                    alt="product"
                    className={`h-24 w-24 rounded-lg object-cover border-2 ${
                      img.isPrimary ? "border-blue-500" : "border-transparent"
                    }`}
                  />

                  {img.isPrimary && (
                    <span className="absolute left-0 top-0 rounded-br-lg rounded-tl-lg bg-blue-500 px-1.5 py-0.5 text-xs font-bold text-white">
                      Primary
                    </span>
                  )}

                  <div className="absolute bottom-0 left-0 right-0 flex justify-between rounded-b-lg bg-black/50 px-1 py-0.5">
                    {!img.isPrimary && (
                      <button
                        type="button"
                        title="Set as primary"
                        onClick={() => handleSetPrimary(img.id)}
                        className="text-xs text-yellow-300 hover:text-yellow-100"
                      >
                        ★
                      </button>
                    )}
                    <button
                      type="button"
                      title="Delete image"
                      onClick={() => handleDeleteImage(img.id)}
                      className="ml-auto text-xs text-red-300 hover:text-red-100"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-gray-400">No images yet.</p>
          )}

          {/* Upload new images */}
          <div className="mt-4 rounded-lg border border-dashed border-gray-300 p-4">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Add Images
            </label>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setNewFiles(Array.from(e.target.files ?? []))}
              className="w-full text-sm"
            />
            <p className="mt-1 text-xs text-gray-400">
              JPEG, PNG, WEBP · Max 5MB each · Select multiple files at once
            </p>

            {newFiles.length > 0 && (
              <button
                type="button"
                disabled={uploadLoading}
                onClick={handleUploadImages}
                className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {uploadLoading
                  ? "Uploading..."
                  : `Upload ${newFiles.length} image${newFiles.length > 1 ? "s" : ""}`}
              </button>
            )}
          </div>
        </div>

        {/* ── Product details form ──────────────────────────────────────────── */}
        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            className="w-full rounded-lg border px-4 py-3"
            placeholder="Title"
            value={form.title}
            onChange={(e) => updateField("title", e.target.value)}
            required
          />

          <textarea
            className="w-full rounded-lg border px-4 py-3"
            placeholder="Description"
            value={form.description}
            onChange={(e) => updateField("description", e.target.value)}
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <input
              className="rounded-lg border px-4 py-3"
              placeholder="Price"
              type="number"
              min="0"
              value={form.price}
              onChange={(e) => updateField("price", e.target.value)}
              required
            />
            <input
              className="rounded-lg border px-4 py-3"
              placeholder="Currency"
              value={form.currency}
              onChange={(e) => updateField("currency", e.target.value)}
            />
          </div>

          <select
            className="w-full rounded-lg border px-4 py-3"
            value={form.condition}
            onChange={(e) => updateField("condition", e.target.value)}
          >
            <option value="new">New</option>
            <option value="like_new">Like new</option>
            <option value="used">Used</option>
          </select>

          {/* Discount section */}
          <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 space-y-3">
            <h2 className="font-semibold text-orange-700">Khuyến mãi (tùy chọn)</h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Giảm giá (%)
                </label>
                <input
                  className="w-full rounded-lg border px-4 py-2.5 text-sm"
                  type="number"
                  min="0"
                  max="100"
                  placeholder="vd. 10"
                  value={form.discountPercent}
                  onChange={(e) => updateField("discountPercent", e.target.value)}
                />
                {form.price && form.discountPercent && Number(form.discountPercent) > 0 && (
                  <p className="mt-1 text-xs text-orange-600">
                    Giá sau giảm:{" "}
                    <span className="font-semibold">
                      {Math.round(Number(form.price) * (1 - Number(form.discountPercent) / 100)).toLocaleString("vi-VN")} {form.currency}
                    </span>
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Điều kiện giảm giá
                </label>
                <input
                  className="w-full rounded-lg border px-4 py-2.5 text-sm"
                  placeholder="vd. Thanh toán MoMo, mua kèm phụ kiện..."
                  value={form.discountCondition}
                  onChange={(e) => updateField("discountCondition", e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <input
              className="rounded-lg border px-4 py-3"
              placeholder="Brand"
              value={form.brand}
              onChange={(e) => updateField("brand", e.target.value)}
            />
            <input
              className="rounded-lg border px-4 py-3"
              placeholder="Model name"
              value={form.modelName}
              onChange={(e) => updateField("modelName", e.target.value)}
            />
          </div>

          <input
            className="w-full rounded-lg border px-4 py-3"
            placeholder="Location"
            value={form.location}
            onChange={(e) => updateField("location", e.target.value)}
          />

          <div>
            <label className="mb-2 block font-semibold">Category</label>
            {categories.length > 0 ? (
              <select
                className="w-full rounded-lg border px-4 py-3"
                value={form.categoryId}
                onChange={(e) => updateField("categoryId", e.target.value)}
                required
              >
                <option value="">-- Select category --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                className="w-full rounded-lg border px-4 py-3"
                placeholder="Category ID"
                value={form.categoryId}
                onChange={(e) => updateField("categoryId", e.target.value)}
                required
              />
            )}
          </div>

          <h2 className="pt-4 text-xl font-semibold">Tech Specs</h2>
          <p className="text-sm text-gray-400">Leave blank any fields that don't apply.</p>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {(
              [
                ["cpu", "CPU"],
                ["ram", "RAM"],
                ["storage", "Storage"],
                ["gpu", "GPU"],
                ["screen", "Screen"],
                ["battery", "Battery"],
                ["operatingSystem", "Operating System"],
              ] as const
            ).map(([name, label]) => (
              <input
                key={name}
                className="rounded-lg border px-4 py-3"
                placeholder={label}
                value={form[name]}
                onChange={(e) => updateField(name, e.target.value)}
              />
            ))}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 rounded-lg border px-4 py-3 font-semibold text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              disabled={loading}
              className="flex-1 rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
