import { apiFetch } from "./api";
import type { Review, ReviewStats } from "../types/review";

export function submitReview(
  productId: string,
  payload: { rating: number; comment?: string },
) {
  return apiFetch<Review>(`/reviews/products/${productId}`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getProductReviews(productId: string): Promise<Review[]> {
  const res = await apiFetch<{ data: Review[] }>(`/reviews/products/${productId}`);
  return res.data ?? [];
}

export function getProductReviewStats(productId: string) {
  return apiFetch<ReviewStats>(`/reviews/products/${productId}/stats`);
}

export async function getSellerReviews(sellerId: string): Promise<Review[]> {
  const res = await apiFetch<{ data: Review[] }>(`/reviews/seller/${sellerId}`);
  return res.data ?? [];
}

export function getSellerReviewStats(sellerId: string) {
  return apiFetch<ReviewStats>(`/reviews/seller/${sellerId}/stats`);
}
