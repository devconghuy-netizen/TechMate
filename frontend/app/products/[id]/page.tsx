import type { Metadata } from "next";
import ProductDetailClient from "./ProductDetailClient";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  try {
    const res = await fetch(`${apiUrl}/products/${id}`, {
      next: { revalidate: 60 },
    });

    if (!res.ok) return { title: "Sản phẩm" };

    const product = await res.json();
    const title: string = product.title ?? "Sản phẩm";
    const rawDesc: string = product.description ?? "";
    const description = rawDesc.length > 0
      ? rawDesc.slice(0, 160)
      : `Mua ${title} trên TechMate`;
    const image: string | undefined = product.images?.[0]?.imageUrl;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        ...(image ? { images: [{ url: image, width: 800, height: 600 }] } : {}),
      },
    };
  } catch {
    return { title: "Sản phẩm" };
  }
}

export default function ProductDetailPage() {
  return <ProductDetailClient />;
}
