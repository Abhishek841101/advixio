
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EnquiryForm from "@/components/products/EnquiryForm";

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

type Product = {
  slug?: string;
};

type ProductResponse = {
  success?: boolean;
  data?: Product | null;
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://advixio360.com"
).replace(/\/+$/, "");

async function getProduct(slug: string): Promise<Product | null> {
  try {
    const response = await fetch(
      `${API_URL}/products/${encodeURIComponent(slug)}`,
      { cache: "no-store" }
    );

    if (!response.ok) return null;

    const result = (await response.json()) as ProductResponse;

    if (!result.success || !result.data) return null;

    return result.data;
  } catch (error) {
    console.error("Enquiry product fetch error:", error);
    return null;
  }
}

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  const productSlug = product?.slug?.trim() || slug;

  return {
    title: `Send Product Enquiry | Advixio360`,
    description:
      "Contact a product supplier and submit your requirement on Advixio360.",
    robots: {
      index: false,
      follow: true,
    },
    alternates: {
      canonical: `${SITE_URL}/products/${encodeURIComponent(
        productSlug
      )}`,
    },
  };
}

export default async function ProductEnquiryPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) notFound();

  const productSlug = product.slug?.trim() || slug;

  return <EnquiryForm slug={productSlug} />;
}
