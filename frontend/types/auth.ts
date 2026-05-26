export type User = {
  id: string;
  email: string;
  fullName: string;
  role: "USER" | "ADMIN";
  avatarUrl?: string | null;
  phone?: string | null;
  address?: string | null;
  dateOfBirth?: string | null;
  hometown?: string | null;
  cccd?: string | null;
  bankId?: string | null;
  bankAccountNumber?: string | null;
  bankAccountName?: string | null;
  momoPhone?: string | null;
  createdAt?: string;
};

export type AuthResponse = {
  user: User;
  accessToken: string;
  refreshToken?: string;
  message?: string;
};

export type RegisterResponse = {
  message: string;
  email: string;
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

export type VerifyOtpPayload = {
  email: string;
  otp: string;
};

export type ResendOtpPayload = {
  email: string;
};
