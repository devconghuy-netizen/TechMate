"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useLanguage } from "../contexts/LanguageContext";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { lang } = useLanguage();
  const isVi = lang === "vi";

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-100 p-8">
      <div className="w-full max-w-md rounded-2xl bg-white p-10 text-center shadow-lg">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
          <span className="text-3xl">⚠️</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900">
          {isVi ? "Đã xảy ra lỗi" : "Something went wrong"}
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          {error.message || (isVi ? "Đã có lỗi không mong muốn xảy ra." : "An unexpected error occurred.")}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={reset}
            className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700"
          >
            {isVi ? "Thử lại" : "Try again"}
          </button>
          <Link
            href="/products"
            className="rounded-lg bg-gray-100 px-5 py-2.5 font-semibold text-gray-700 hover:bg-gray-200"
          >
            {isVi ? "Về trang chủ" : "Go home"}
          </Link>
        </div>
      </div>
    </main>
  );
}
