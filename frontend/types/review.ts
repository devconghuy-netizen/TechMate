export type Review = {
  id: string;
  productId: string;
  reviewerId: string;
  sellerId: string;
  rating: number;
  comment?: string;
  createdAt: string;
  reviewer?: {
    id: string;
    fullName: string;
    avatarUrl?: string | null;
  };
  product?: {
    id: string;
    title: string;
  };
};

export type ReviewStats = {
  averageRating: number;
  totalReviews: number;
  ratingCounts?: Record<string, number>;
};
