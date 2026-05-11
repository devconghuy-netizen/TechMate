export type User = {
  id: string;
  email: string;
  fullName: string;
  role: "USER" | "ADMIN";
  avatarUrl?: string | null;
  phone?: string | null;
  address?: string | null;
  createdAt?: string;
};

export type AuthResponse = {
  user: User;
  accessToken: string;
  refreshToken?: string;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type RegisterPayload = {
  email: string;
  password: string;
  fullName: string;
};