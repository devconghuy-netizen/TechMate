import { apiFetch } from "./api";
import type { User } from "../types/auth";

export type UpdateMePayload = {
  fullName?: string;
  phone?: string;
  dateOfBirth?: string;
  hometown?: string;
  cccd?: string;
  bankId?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
  momoPhone?: string;
};

export async function getMe(): Promise<User> {
  const res = await apiFetch<{ user: User }>("/users/me");
  return res.user;
}

export async function updateMe(payload: UpdateMePayload): Promise<User> {
  const res = await apiFetch<{ user: User }>("/users/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res.user;
}

export async function uploadAvatar(file: File): Promise<User> {
  const form = new FormData();
  form.append("file", file);
  const res = await apiFetch<{ user: User }>("/users/me/avatar", {
    method: "POST",
    body: form,
  });
  return res.user;
}

export function getUserById(id: string) {
  return apiFetch<User>(`/users/${id}`);
}
