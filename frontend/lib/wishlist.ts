import type { Product } from "../types/product";

const KEY = "tm_wishlist";

export function getWishlist(): Product[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function isInWishlist(productId: string): boolean {
  return getWishlist().some((p) => p.id === productId);
}

export function toggleWishlist(product: Product): boolean {
  const list = getWishlist();
  const exists = list.some((p) => p.id === product.id);
  if (exists) {
    localStorage.setItem(KEY, JSON.stringify(list.filter((p) => p.id !== product.id)));
    return false;
  } else {
    localStorage.setItem(KEY, JSON.stringify([...list, product]));
    return true;
  }
}

export function removeFromWishlist(productId: string): void {
  localStorage.setItem(
    KEY,
    JSON.stringify(getWishlist().filter((p) => p.id !== productId)),
  );
}
