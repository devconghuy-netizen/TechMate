import { apiFetch } from "./api";
import type {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  RegisterResponse,
  ResendOtpPayload,
  VerifyOtpPayload,
} from "../types/auth";

export function login(payload: LoginPayload) {
  return apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// register bây giờ trả về { message, email } thay vì token
export function register(payload: RegisterPayload) {
  return apiFetch<RegisterResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function verifyOtp(payload: VerifyOtpPayload) {
  return apiFetch<AuthResponse>("/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function resendOtp(payload: ResendOtpPayload) {
  return apiFetch<{ message: string; email: string }>("/auth/resend-otp", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function saveAuth(data: AuthResponse) {
  localStorage.setItem("accessToken", data.accessToken);

  if (data.refreshToken) {
    localStorage.setItem("refreshToken", data.refreshToken);
  }

  localStorage.setItem("user", JSON.stringify(data.user));
}

export function logout() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
}
