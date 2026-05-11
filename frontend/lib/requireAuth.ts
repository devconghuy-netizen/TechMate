// frontend/lib/requireAuth.ts

export function requireAuth() {
  const token = localStorage.getItem("accessToken");

  if (!token) {
    window.location.href = "/login";
    return false;
  }

  return true;
}

export function requireAdmin() {
  const token = localStorage.getItem("accessToken");
  const userRaw = localStorage.getItem("user");

  if (!token || !userRaw) {
    window.location.href = "/login";
    return false;
  }

  const user = JSON.parse(userRaw);

  if (user.role?.toUpperCase() !== "ADMIN") {
    window.location.href = "/products";
    return false;
  }

  return true;
}