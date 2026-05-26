"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import { getUnreadCount } from "../lib/notifications";
import { socket } from "../lib/socket";
import { useLanguage } from "../contexts/LanguageContext";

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
  const { t, lang, toggleLang } = useLanguage();

  const [user, setUser] = useState<User | null>(null);
  const [unread, setUnread] = useState(0);
  const [adminOpen, setAdminOpen] = useState(false);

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

    router.push("/products");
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
        <Link href="/products" className="text-xl font-bold text-blue-600">
          TechMate
        </Link>

        <nav className="flex items-center gap-2">
          {/* Products — always visible */}
          <Link href="/products" className={linkClass("/products", true)}>
            {t.nav.products}
          </Link>

          {user ? (
            /* ── Logged-in nav ── */
            <>
              <Link href="/products/my" className={linkClass("/products/my")}>
                {t.nav.myProducts}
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
                {t.nav.chat}
              </button>

              <Link
                href="/notifications"
                className={`relative rounded-lg px-3 py-2 text-sm font-medium ${
                  pathname.startsWith("/notifications")
                    ? "bg-blue-600 text-white"
                    : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                {t.nav.notifications}
                {unread > 0 && (
                  <span className="absolute -right-2 -top-2 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </Link>

              <Link href="/wishlist" className={linkClass("/wishlist")}>
                ♥ {t.nav.wishlist}
              </Link>

              <Link href="/orders/my" className={linkClass("/orders")}>
                {t.nav.myOrders}
              </Link>

              <Link href="/profile" className={linkClass("/profile")}>
                {t.nav.profile}
              </Link>

              {isAdmin && (
                <div
                  className="relative"
                  onMouseEnter={() => setAdminOpen(true)}
                  onMouseLeave={() => setAdminOpen(false)}
                >
                  <button
                    type="button"
                    className={`flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium ${
                      pathname.startsWith("/admin")
                        ? "bg-blue-600 text-white"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    {t.nav.admin}
                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {adminOpen && (
                    <div className="absolute right-0 top-full z-50 w-44 pt-1">
                      <div className="rounded-lg border border-gray-100 bg-white py-1 shadow-lg">
                        <Link
                          href="/admin/dashboard"
                          className={`block px-4 py-2 text-sm ${
                            pathname.startsWith("/admin/dashboard")
                              ? "bg-blue-50 font-medium text-blue-600"
                              : "text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          {t.nav.dashboard}
                        </Link>
                        <Link
                          href="/admin/products"
                          className={`block px-4 py-2 text-sm ${
                            pathname.startsWith("/admin/products")
                              ? "bg-blue-50 font-medium text-blue-600"
                              : "text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          {t.nav.products}
                        </Link>
                        <Link
                          href="/admin/categories"
                          className={`block px-4 py-2 text-sm ${
                            pathname.startsWith("/admin/categories")
                              ? "bg-blue-50 font-medium text-blue-600"
                              : "text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          {t.nav.categories}
                        </Link>
                        <Link
                          href="/admin/reports"
                          className={`block px-4 py-2 text-sm ${
                            pathname.startsWith("/admin/reports")
                              ? "bg-blue-50 font-medium text-blue-600"
                              : "text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          {t.nav.reports}
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Language toggle */}
              <button
                type="button"
                onClick={toggleLang}
                className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-colors"
                title={lang === "vi" ? "Switch to English" : "Chuyển sang Tiếng Việt"}
              >
                {lang === "vi" ? "EN" : "VI"}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                {t.nav.logout}
              </button>
            </>
          ) : (
            /* ── Guest nav ── */
            <>
              {/* Language toggle */}
              <button
                type="button"
                onClick={toggleLang}
                className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-colors"
                title={lang === "vi" ? "Switch to English" : "Chuyển sang Tiếng Việt"}
              >
                {lang === "vi" ? "EN" : "VI"}
              </button>

              <Link
                href="/register"
                className="rounded-lg border border-blue-600 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
              >
                {t.auth.register}
              </Link>

              <Link
                href="/login"
                className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                {t.auth.login}
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
