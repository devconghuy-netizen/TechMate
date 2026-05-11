export type Category = {
  id: string;
  name: string;
  slug: string;
  type: string;
};

export type ProductImage = {
  id: string;
  productId: string;
  imageUrl: string;
  publicId?: string | null;
  isPrimary: boolean;
  sortOrder: number;
  createdAt: string;
};

export type Product = {
  id: string;
  title: string;
  description?: string;
  price: string;
  currency: string;
  brand?: string;
  modelName?: string;
  condition?: string;
  status?: string;
  location?: string;
  images?: ProductImage[];
  createdAt: string;

  seller?: {
    id: string;
    fullName: string;
    avatarUrl?: string | null;
  };

  category?: {
    id: string;
    name: string;
    slug: string;
    type: string;
  };

  techSpecs?: {
    cpu?: string | null;
    ram?: string | null;
    storage?: string | null;
    gpu?: string | null;
    screen?: string | null;
    battery?: string | null;
    operatingSystem?: string | null;
  };
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ProductListResponse = {
  data: Product[];
  meta: PaginationMeta;
};