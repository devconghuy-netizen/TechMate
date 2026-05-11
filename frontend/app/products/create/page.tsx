"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "../../../lib/api";
import { uploadProductImage } from "../../../lib/products";
import { getCategories } from "../../../lib/categories";
import type { Product, Category } from "../../../types/product";
import { requireAuth } from "../../../lib/requireAuth";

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

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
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
      .catch(() => setCategoriesError("Could not load categories"));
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

      if (imageFile) {
        await uploadProductImage(createdProduct.id, imageFile);
      }

      router.push("/products/my");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create product failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-3xl rounded-2xl bg-white p-8 shadow">
        <h1 className="text-3xl font-bold">Create Product</h1>
        <p className="mt-2 text-gray-500">Add a new TechMate product</p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-2 block font-semibold">Product Image</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="w-full rounded-lg border px-4 py-3"
            />
            <p className="mt-1 text-sm text-gray-400">JPEG, PNG, WEBP. Max 5MB.</p>
          </div>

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
            {categoriesError ? (
              <p className="text-sm text-red-500">{categoriesError}</p>
            ) : (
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

          <button
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? "Creating..." : "Create Product"}
          </button>
        </form>
      </div>
    </main>
  );
}
