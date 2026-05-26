"use client";

import Link from "next/link";
import { useLanguage } from "../contexts/LanguageContext";

export default function NotFound() {
  const { lang } = useLanguage();
  const isVi = lang === "vi";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-100 p-8">
      <div className="w-full max-w-md rounded-2xl bg-white p-10 text-center shadow-lg">
        <p className="text-8xl font-black text-blue-600">404</p>
        <h1 className="mt-4 text-2xl font-bold text-gray-900">
          {isVi ? "Trang không tồn tại" : "Page Not Found"}
        </h1>
        <p className="mt-2 text-gray-500">
          {isVi
            ? "Trang bạn đang tìm kiếm không tồn tại hoặc đã bị di chuyển."
            : "The page you're looking for doesn't exist or has been moved."}
        </p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-2.5 font-semibold text-white hover:bg-blue-700"
        >
          {isVi ? "Về trang sản phẩm" : "Back to Products"}
        </Link>
      </div>
    </main>
  );
}
