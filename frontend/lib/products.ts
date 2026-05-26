import { apiFetch } from "./api";
import type { Product, ProductListResponse, ProductImage } from "../types/product";

export type UpdateProductPayload = {
  title?: string;
  description?: string;
  price?: number;
  currency?: string;
  condition?: "new" | "used" | "like_new";
  brand?: string;
  modelName?: string;
  location?: string;
  categoryId?: string;
  discountPercent?: number | null;
  discountCondition?: string | null;
  techSpecs?: {
    categoryType?: string;
    cpu?: string;
    ram?: string;
    storage?: string;
    gpu?: string;
    screen?: string;
    battery?: string;
    operatingSystem?: string;
  };
};

export function calcDiscountedPrice(price: number, discountPercent?: number | null): number | null {
  if (!discountPercent || discountPercent <= 0) return null;
  return Math.round(price * (1 - discountPercent / 100));
}

export function getProducts(query = "?page=1&limit=10") {
  return apiFetch<ProductListResponse>(`/products${query}`);
}

export function getMyProducts(query = "?page=1&limit=10") {
  return apiFetch<ProductListResponse>(`/products/my${query}`);
}

export function getProductById(id: string) {
  return apiFetch<Product>(`/products/${id}`);
}

export function updateProduct(id: string, payload: UpdateProductPayload) {
  return apiFetch<Product>(`/products/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteProduct(id: string) {
  return apiFetch(`/products/${id}`, { method: "DELETE" });
}

export function deleteProductImage(productId: string, imageId: string) {
  return apiFetch(`/products/${productId}/images/${imageId}`, { method: "DELETE" });
}

export function setPrimaryImage(productId: string, imageId: string) {
  return apiFetch(`/products/${productId}/images/${imageId}/primary`, { method: "PATCH" });
}

export function uploadProductImage(productId: string, file: File) {
  const formData = new FormData();
  formData.append("file", file);

  return apiFetch<ProductImage>(`/products/${productId}/images/upload`, {
    method: "POST",
    body: formData,
  });
}