"use client";

import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";

const PUBLIC_PATHS = ["/login", "/register", "/verify-email"];

export default function AuthGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    const isPublicPage = PUBLIC_PATHS.includes(pathname);

    if (!token && !isPublicPage) {
      router.push("/login");
      return;
    }

    if (token && isPublicPage) {
      router.push("/products");
      return;
    }

    setChecking(false);
  }, [pathname, router]);

  if (checking) {
    return <div className="p-8">Loading...</div>;
  }

  return <>{children}</>;
}