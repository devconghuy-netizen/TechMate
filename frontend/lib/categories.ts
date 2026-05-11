import { apiFetch } from "./api";
import type { Category } from "../types/product";

export type CategoryPayload = {
  name: string;
  slug: string;
  type: string;
};

export function getCategories() {
  return apiFetch<Category[]>("/categories");
}

export function createCategory(payload: CategoryPayload) {
  return apiFetch<Category>("/categories", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateCategory(id: string, payload: Partial<CategoryPayload>) {
  return apiFetch<Category>(`/categories/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteCategory(id: string) {
  return apiFetch(`/categories/${id}`, { method: "DELETE" });
}
