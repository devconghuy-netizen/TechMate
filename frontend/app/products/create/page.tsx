"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "../../../lib/api";
import { uploadProductImage } from "../../../lib/products";
import { getCategories } from "../../../lib/categories";
import type { Product, Category } from "../../../types/product";
import { requireAuth } from "../../../lib/requireAuth";
import { useLanguage } from "../../../contexts/LanguageContext";

type CreateProductPayload = {
  title: string;
  description?: string;
  price: number;
  currency: string;
  condition: "new" | "used" | "like_new";
  brand?: string;
  modelName?: string;
  location?: string;
  categoryId: string;
  discountPercent?: number;
  discountCondition?: string;
  techSpecs?: {
    categoryType: string;
    cpu?: string;
    ram?: string;
    storage?: string;
    gpu?: string;
    screen?: string;
    battery?: string;
    operatingSystem?: string;
  };
};

export default function CreateProductPage() {
  const router = useRouter();
  const { t } = useLanguage();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesError, setCategoriesError] = useState("");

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
    getCategories()
      .then(setCategories)
      .catch(() => setCategoriesError(t.common.error));
  }, []);

  const selectedCategory = categories.find((c) => c.id === form.categoryId);

  function updateField(name: string, value: string) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const payload: CreateProductPayload = {
        title: form.title,
        description: form.description,
        price: Number(form.price),
        currency: form.currency,
        condition: form.condition as CreateProductPayload["condition"],
        brand: form.brand,
        modelName: form.modelName,
        location: form.location,
        categoryId: form.categoryId,
        discountPercent: form.discountPercent ? Number(form.discountPercent) : undefined,
        discountCondition: form.discountCondition.trim() || undefined,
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
      };

      const createdProduct = await apiFetch<Product>("/products", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      for (const file of imageFiles) {
        await uploadProductImage(createdProduct.id, file);
      }

      router.push("/products/my");
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-3xl rounded-2xl bg-white p-8 shadow">
        <h1 className="text-3xl font-bold">{t.products.createProduct}</h1>
        <p className="mt-2 text-gray-500">{t.products.fillInfo}</p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-2 block font-semibold">{t.products.productImages}</label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-8 hover:border-blue-400 hover:bg-blue-50 transition">
              <span className="text-3xl">📷</span>
              <span className="mt-2 text-sm font-medium text-gray-600">{t.products.clickToSelect}</span>
              <span className="text-xs text-gray-400">JPEG, PNG, WEBP · {t.products.addImages}</span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const newFiles = Array.from(e.target.files ?? []);
                  setImageFiles((prev) => [...prev, ...newFiles]);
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
                      className="h-24 w-24 rounded-lg object-cover border"
                    />
                    {idx === 0 && (
                      <span className="absolute left-0 top-0 rounded-br-lg rounded-tl-lg bg-blue-500 px-1.5 py-0.5 text-xs font-bold text-white">
                        {t.products.main}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setImageFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white text-xs hover:bg-red-600"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <input
            className="w-full rounded-lg border px-4 py-3"
            placeholder={t.products.nameRequired}
            value={form.title}
            onChange={(e) => updateField("title", e.target.value)}
            required
          />

          <textarea
            className="w-full rounded-lg border px-4 py-3"
            placeholder={t.products.description}
            value={form.description}
            onChange={(e) => updateField("description", e.target.value)}
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <input
              className="rounded-lg border px-4 py-3"
              placeholder={t.products.priceRequired}
              type="number"
              min="0"
              value={form.price}
              onChange={(e) => updateField("price", e.target.value)}
              required
            />

            <input
              className="rounded-lg border px-4 py-3"
              placeholder={t.products.currency}
              value={form.currency}
              onChange={(e) => updateField("currency", e.target.value)}
            />
          </div>

          <select
            className="w-full rounded-lg border px-4 py-3"
            value={form.condition}
            onChange={(e) => updateField("condition", e.target.value)}
          >
            <option value="new">{t.products.conditionNew}</option>
            <option value="like_new">{t.products.conditionLikeNew}</option>
            <option value="used">{t.products.conditionUsed}</option>
          </select>

          {/* Discount section */}
          <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 space-y-3">
            <h2 className="font-semibold text-orange-700">{t.products.promotionOptional}</h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t.products.discountPercent}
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
                    {t.products.priceAfterDiscount}:{" "}
                    <span className="font-semibold">
                      {Math.round(Number(form.price) * (1 - Number(form.discountPercent) / 100)).toLocaleString("vi-VN")} {form.currency}
                    </span>
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t.products.discountConditionOptional}
                </label>
                <input
                  className="w-full rounded-lg border px-4 py-2.5 text-sm"
                  placeholder={t.products.discountConditionPlaceholder}
                  value={form.discountCondition}
                  onChange={(e) => updateField("discountCondition", e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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

          <input
            className="w-full rounded-lg border px-4 py-3"
            placeholder={t.products.location}
            value={form.location}
            onChange={(e) => updateField("location", e.target.value)}
          />

          <div>
            <label className="mb-2 block font-semibold">{t.products.category}</label>
            {categoriesError ? (
              <p className="text-sm text-red-500">{categoriesError}</p>
            ) : (
              <select
                className="w-full rounded-lg border px-4 py-3"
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
            )}
          </div>

          <h2 className="pt-4 text-xl font-semibold">{t.products.techSpecs}</h2>
          <p className="text-sm text-gray-400">{t.products.techSpecsOptional}</p>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {(
              [
                ["cpu", t.products.cpu],
                ["ram", t.products.ram],
                ["storage", t.products.storage],
                ["gpu", t.products.gpu],
                ["screen", t.products.screen],
                ["battery", t.products.battery],
                ["operatingSystem", t.products.os],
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

          <button
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? t.products.creating : t.products.createProduct}
          </button>
        </form>
      </div>
    </main>
  );
}
