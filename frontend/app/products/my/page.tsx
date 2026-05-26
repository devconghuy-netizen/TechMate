"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMyProducts, deleteProduct, updateProduct, calcDiscountedPrice, uploadProductImage, deleteProductImage, setPrimaryImage } from "../../../lib/products";
import type { Product, ProductImage, ProductListResponse } from "../../../types/product";
import { requireAuth } from "../../../lib/requireAuth";
import { SkeletonProductGrid } from "../../../components/Skeleton";
import { EmptyState } from "../../../components/EmptyState";

function DiscountEditPanel({
  product,
  onSave,
  onClose,
}: {
  product: Product;
  onSave: (p: Product) => void;
  onClose: () => void;
}) {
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
      setError(e instanceof Error ? e.message : "Lưu thất bại");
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
      <p className="text-xs font-semibold text-orange-700">Chỉnh sửa khuyến mãi</p>
      <div className="flex gap-2">
        <div className="w-24">
          <input
            type="number"
            min="0"
            max="100"
            placeholder="% giảm"
            className="w-full rounded-lg border px-3 py-2 text-sm"
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
          />
        </div>
        <input
          placeholder="Điều kiện (tùy chọn)"
          className="flex-1 rounded-lg border px-3 py-2 text-sm"
          value={condition}
          onChange={(e) => setCondition(e.target.value)}
        />
      </div>
      {previewPrice !== null && (
        <p className="text-xs text-orange-600">
          Giá sau giảm: <span className="font-semibold">{previewPrice.toLocaleString("vi-VN")} {product.currency}</span>
        </p>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100"
        >
          Hủy
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={loading}
          className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
        >
          {loading ? "Đang lưu..." : "Lưu"}
        </button>
      </div>
    </div>
  );
}

function ImageEditPanel({
  product,
  onUpdate,
  onClose,
}: {
  product: Product;
  onUpdate: (images: ProductImage[]) => void;
  onClose: () => void;
}) {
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
      setError(e instanceof Error ? e.message : "Upload thất bại");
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
      setError(e instanceof Error ? e.message : "Xóa thất bại");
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
      setError(e instanceof Error ? e.message : "Thất bại");
    }
  }

  return (
    <div className="border-t bg-blue-50 px-4 py-3 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-blue-700">Quản lý ảnh sản phẩm</p>
        <button type="button" onClick={onClose} className="text-xs text-gray-400 hover:text-gray-600">Đóng</button>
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
                  Chính
                </span>
              )}
              <div className="absolute bottom-0 left-0 right-0 flex justify-between rounded-b-lg bg-black/50 px-1 py-0.5">
                {!img.isPrimary && (
                  <button
                    type="button"
                    onClick={() => handleSetPrimary(img.id)}
                    className="text-[10px] text-yellow-300 hover:text-yellow-100"
                    title="Đặt làm ảnh chính"
                  >
                    ★
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(img.id)}
                  className="ml-auto text-[10px] text-red-300 hover:text-red-100"
                  title="Xóa ảnh"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-gray-400">Chưa có ảnh nào.</p>
      )}

      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-blue-300 px-3 py-2 text-xs font-medium text-blue-600 hover:bg-blue-100 transition">
        {uploading ? "Đang tải lên..." : "＋ Thêm ảnh"}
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

function getStatusClass(status?: string) {
  if (status === "active") return "bg-green-100 text-green-700";
  if (status === "pending") return "bg-yellow-100 text-yellow-700";
  if (status === "hidden") return "bg-gray-200 text-gray-700";
  if (status === "rejected") return "bg-red-100 text-red-700";
  if (status === "sold") return "bg-blue-100 text-blue-700";
  return "bg-gray-100 text-gray-600";
}

export default function MyProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<ProductListResponse["meta"] | null>(null);

  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [discountOpenId, setDiscountOpenId] = useState<string | null>(null);
  const [imageOpenId, setImageOpenId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function handleDelete(p: Product) {
    if (!window.confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
    setDeletingId(p.id);
    try {
      await deleteProduct(p.id);
      setProducts((prev) => prev.filter((x) => x.id !== p.id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeletingId(null);
    }
  }

  async function fetchData(currentPage = page) {
    try {
      setError("");
      setLoading(true);

      const res = await getMyProducts(`?page=${currentPage}&limit=10`);

      setProducts(res.data);
      setMeta(res.meta);
    } catch (err) {
      setProducts([]);
      setError(err instanceof Error ? err.message : "Failed to load products");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!requireAuth()) return;
    fetchData(page);
  }, [page]);

  if (loading) {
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
            <h1 className="text-3xl font-bold">My Products</h1>
            <p className="mt-1 text-gray-500">
              View your pending, active, hidden, rejected, and sold products.
            </p>
          </div>

          <div className="flex gap-3">
            <Link
              href="/products"
              className="rounded-lg bg-white px-4 py-2 font-semibold text-gray-700 shadow hover:bg-gray-50"
            >
              All Products
            </Link>

            <Link
              href="/products/create"
              className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
            >
              + Create Product
            </Link>
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-600">
            {error}. Please login again.
          </div>
        )}

        {/* EMPTY */}
        {!error && products.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              icon="📦"
              title="Bạn chưa có sản phẩm nào"
              description="Hãy đăng sản phẩm đầu tiên của bạn lên TechMate."
              action={{ label: "+ Đăng sản phẩm", href: "/products/create" }}
            />
          </div>
        ) : (
          <>
            {/* GRID */}
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              {products.map((p) => (
                <div key={p.id} className="rounded-xl bg-white shadow transition hover:-translate-y-1 hover:shadow-lg overflow-hidden">
                  <Link href={`/products/${p.id}`} className="block p-4">
                    {p.images?.[0]?.imageUrl ? (
                      <img
                        src={p.images[0].imageUrl}
                        alt={p.title}
                        className="h-48 w-full rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-48 w-full items-center justify-center rounded-lg bg-gray-200 text-gray-400">
                        No image
                      </div>
                    )}

                    <div className="mt-4 flex items-start justify-between gap-3">
                      <h2 className="text-lg font-semibold">{p.title}</h2>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(p.status)}`}>
                        {p.status}
                      </span>
                    </div>

                    <p className="mt-1 text-gray-500">{p.brand}</p>

                    {/* Price with discount */}
                    {(() => {
                      const discounted = calcDiscountedPrice(Number(p.price), p.discountPercent);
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

                  <div className="flex gap-2 border-t px-4 py-3">
                    <Link
                      href={`/products/${p.id}/edit`}
                      className="flex-1 rounded-lg bg-gray-100 px-3 py-2 text-center text-sm font-semibold text-gray-700 hover:bg-gray-200"
                    >
                      Sửa
                    </Link>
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
                      title="Quản lý ảnh"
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
                      title="Chỉnh sửa khuyến mãi"
                    >
                      %
                    </button>
                    <button
                      onClick={() => handleDelete(p)}
                      disabled={deletingId === p.id}
                      className="flex-1 rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-200 disabled:opacity-50"
                    >
                      {deletingId === p.id ? "..." : "Xóa"}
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
                        setProducts((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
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
                  Previous
                </button>

                <span className="font-semibold">
                  Page {meta.page} / {meta.totalPages}
                </span>

                <button
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg bg-white px-4 py-2 font-semibold shadow disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}