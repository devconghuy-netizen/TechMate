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

export function getSellerReviews(sellerId: string) {
  return apiFetch<Review[]>(`/reviews/seller/${sellerId}`);
}

export function getSellerReviewStats(sellerId: string) {
  return apiFetch<ReviewStats>(`/reviews/seller/${sellerId}/stats`);
}
