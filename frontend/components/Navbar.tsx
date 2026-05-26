"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import { getUnreadCount } from "../lib/notifications";
import { socket } from "../lib/socket";

type User = {
  id: string;
  email?: string;
  fullName?: string;
  role?: string;
};

type MeResponse = {
  user: User;
};

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [unread, setUnread] = useState(0);

  async function loadUserAndNotifications() {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      setUser(null);
      setUnread(0);
      return;
    }

    try {
      const me = await apiFetch<MeResponse>("/auth/me");
      setUser(me.user);
      localStorage.setItem("user", JSON.stringify(me.user));

      const res = await getUnreadCount();
      setUnread(res.count);
    } catch {
      setUser(null);
      setUnread(0);
    }
  }

  useEffect(() => {
    loadUserAndNotifications();
  }, [pathname]);

  useEffect(() => {
    async function refreshUnread() {
      try {
        const res = await getUnreadCount();
        setUnread(res.count);
      } catch {
        // ignore
      }
    }

    window.addEventListener("notificationsUpdated", refreshUnread);
    // Khi access token được refresh thành công, load lại thông tin user
    window.addEventListener("tokenRefreshed", loadUserAndNotifications);
    return () => {
      window.removeEventListener("notificationsUpdated", refreshUnread);
      window.removeEventListener("tokenRefreshed", loadUserAndNotifications);
    };
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");

    if (!token) return;

    socket.auth = { token };

    if (!socket.connected) {
      socket.connect();
    }

    function handleNewNotification() {
      setUnread((prev) => prev + 1);
    }

    socket.on("newNotification", handleNewNotification);

    return () => {
      socket.off("newNotification", handleNewNotification);
    };
  }, [user?.id]);

  function handleLogout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");

    setUser(null);
    setUnread(0);

    if (socket.connected) {
      socket.disconnect();
    }

    router.push("/login");
  }

  function handleGoChat() {
    router.push("/chat");
  }

  const linkClass = (path: string, exact = false) =>
    `px-3 py-2 rounded-lg text-sm font-medium ${
      (exact ? pathname === path : pathname.startsWith(path))
        ? "bg-blue-600 text-white"
        : "text-gray-700 hover:bg-gray-100"
    }`;

  const isAdmin = user?.role?.toUpperCase() === "ADMIN";

  return (
    <header className="bg-white shadow">
      <div className="mx-auto flex max-w-6xl items-center justify-between p-4">
        <Link
          href={user ? "/products" : "/login"}
          className="text-xl font-bold text-blue-600"
        >
          TechMate
        </Link>

        {user && (
          <nav className="flex items-center gap-2">
            <Link href="/products" className={linkClass("/products", true)}>
              Products
            </Link>

            <Link href="/products/my" className={linkClass("/products/my")}>
              My Products
            </Link>

            <Link
              href="/products/create"
              className={linkClass("/products/create")}
            >
              Create
            </Link>

            <button
              type="button"
              onClick={handleGoChat}
              className={`rounded-lg px-3 py-2 text-sm font-medium ${
                pathname.startsWith("/chat")
                  ? "bg-blue-600 text-white"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              Chat
            </button>

            <Link
              href="/notifications"
              className={`relative rounded-lg px-3 py-2 text-sm font-medium ${
                pathname.startsWith("/notifications")
                  ? "bg-blue-600 text-white"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              Thông báo
              {unread > 0 && (
                <span className="absolute -right-2 -top-2 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>

            <Link href="/wishlist" className={linkClass("/wishlist")}>
              ♥ Wishlist
            </Link>

            <Link href="/orders/my" className={linkClass("/orders")}>
              My Orders
            </Link>

            <Link href="/profile" className={linkClass("/profile")}>
              Profile
            </Link>

            {isAdmin && (
              <>
                <Link href="/admin/dashboard" className={linkClass("/admin/dashboard")}>
                  Dashboard
                </Link>
                <Link href="/admin/products" className={linkClass("/admin/products")}>
                  Products (Admin)
                </Link>
                <Link href="/admin/categories" className={linkClass("/admin/categories")}>
                  Categories (Admin)
                </Link>
                <Link href="/admin/reports" className={linkClass("/admin/reports")}>
                  Reports (Admin)
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Logout
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}