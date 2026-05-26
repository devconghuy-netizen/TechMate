"use client";

import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";

// Pages where logged-in users should be redirected away (to /products)
const AUTH_ONLY_PAGES = ["/login", "/register", "/verify-email"];

// Pages that require authentication — everything else is guest-accessible
function isProtectedPath(pathname: string): boolean {
  if (pathname.startsWith("/chat")) return true;
  if (pathname.startsWith("/orders")) return true;
  if (pathname.startsWith("/notifications")) return true;
  if (pathname.startsWith("/wishlist")) return true;
  if (pathname.startsWith("/admin")) return true;
  if (pathname === "/profile") return true;
  if (pathname === "/products/my") return true;
  if (pathname === "/products/create") return true;
  // /products/[id]/edit
  if (/^\/products\/[^/]+\/edit$/.test(pathname)) return true;
  return false;
}

export default function AuthGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    const isAuthPage = AUTH_ONLY_PAGES.includes(pathname);

    if (!token && isProtectedPath(pathname)) {
      router.push("/login");
      return;
    }

    if (token && isAuthPage) {
      router.push("/products");
      return;
    }

    setChecking(false);
  }, [pathname, router]);

  if (checking) {
    return <div className="p-8" />;
  }

  return <>{children}</>;
}
