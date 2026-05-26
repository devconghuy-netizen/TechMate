export type OrderStatus =
  | "pending"
  | "paid"
  | "confirmed"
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
  note?: string;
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
    email?: string;
    phone?: string | null;
    avatarUrl?: string | null;
  };
  seller?: {
    id: string;
    fullName: string;
    phone?: string | null;
    avatarUrl?: string | null;
    bankId?: string | null;
    bankAccountNumber?: string | null;
    bankAccountName?: string | null;
    momoPhone?: string | null;
  };
};

export type MyOrdersResponse = {
  buyerOrders: Order[];
  sellerOrders: Order[];
};
