export type OrderStatus =
  | "pending"
  | "confirmed"
  | "paid"
  | "completed"
  | "cancelled";

export type Order = {
  id: string;
  productId: string;
  buyerId: string;
  sellerId: string;
  status: OrderStatus;
  price: string;
  currency: string;
  createdAt: string;
  updatedAt: string;
  product?: {
    id: string;
    title: string;
    brand?: string;
    images?: Array<{ imageUrl: string; isPrimary?: boolean }>;
  };
  buyer?: {
    id: string;
    fullName: string;
    avatarUrl?: string | null;
  };
  seller?: {
    id: string;
    fullName: string;
    avatarUrl?: string | null;
  };
};

export type MyOrdersResponse = {
  buyerOrders: Order[];
  sellerOrders: Order[];
};
