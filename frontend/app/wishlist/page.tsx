"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getWishlist, removeFromWishlist } from "../../lib/wishlist";
import type { Product } from "../../types/product";
import { EmptyState } from "../../components/EmptyState";

export default function WishlistPage() {
  const [items, setItems] = useState<Product[]>([]);

  useEffect(() => {
    setItems(getWishlist());
  }, []);

  function handleRemove(productId: string) {
    removeFromWishlist(productId);
    setItems((prev) => prev.filter((p) => p.id !== productId));
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Wishlist</h1>
            <p className="mt-1 text-gray-500">
              {items.length} saved {items.length === 1 ? "product" : "products"}
            </p>
          </div>

          <Link
            href="/products"
            className="rounded-lg bg-white px-4 py-2 font-semibold text-gray-700 shadow hover:bg-gray-50"
          >
            Browse Products
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              icon="♡"
              title="Wishlist của bạn đang trống"
              description="Nhấn ♡ trên bất kỳ sản phẩm nào để lưu vào đây."
              action={{ label: "Khám phá sản phẩm", href: "/products" }}
            />
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {items.map((p) => (
              <div
                key={p.id}
                className="relative rounded-xl bg-white shadow transition hover:-translate-y-1 hover:shadow-lg"
              >
                <Link href={`/products/${p.id}`} className="block p-4">
                  {p.images?.[0]?.imageUrl ? (
                    <img
                      src={p.images[0].imageUrl}
                      alt={p.title}
                      className="h-48 w-full rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-48 items-center justify-center rounded-lg bg-gray-200 text-gray-400">
                      No image
                    </div>
                  )}

                  <h2 className="mt-3 text-lg font-semibold">{p.title}</h2>
                  <p className="text-gray-500">{p.brand}</p>
                  <p className="mt-2 font-bold text-blue-600">
                    {Number(p.price).toLocaleString("vi-VN")} {p.currency}
                  </p>
                  <p className="text-sm text-gray-400">{p.condition}</p>
                </Link>

                {/* Remove button */}
                <button
                  type="button"
                  onClick={() => handleRemove(p.id)}
                  title="Remove from wishlist"
                  className="absolute right-6 top-6 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-md transition hover:scale-110"
                >
                  <span className="text-lg leading-none text-red-500">♥</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
