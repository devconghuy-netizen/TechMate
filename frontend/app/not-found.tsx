import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-100 p-8">
      <div className="w-full max-w-md rounded-2xl bg-white p-10 text-center shadow-lg">
        <p className="text-8xl font-black text-blue-600">404</p>
        <h1 className="mt-4 text-2xl font-bold text-gray-900">Trang không tồn tại</h1>
        <p className="mt-2 text-gray-500">
          Trang bạn đang tìm kiếm không tồn tại hoặc đã bị di chuyển.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-2.5 font-semibold text-white hover:bg-blue-700"
        >
          Về trang sản phẩm
        </Link>
      </div>
    </main>
  );
}
