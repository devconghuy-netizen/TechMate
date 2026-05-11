import { apiFetch } from "./api";
import type { User } from "../types/auth";

export type UpdateMePayload = {
  fullName?: string;
  phone?: string;
};

export function getMe() {
  return apiFetch<User>("/users/me");
}

export function updateMe(payload: UpdateMePayload) {
  return apiFetch<User>("/users/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function getUserById(id: string) {
  return apiFetch<User>(`/users/${id}`);
}
