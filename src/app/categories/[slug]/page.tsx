
import { notFound } from "next/navigation";

import CategoryHeader from "@/components/categories/CategoryHeader";
import CategorySidebar from "@/components/categories/CategorySidebar";
import CategoryGrid from "@/components/categories/CategoryGrid";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000/api"
).replace(/\/+$/, "");

type Category = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  longDescription?: string;
  h1Heading?: string;
  metaTitle?: string;
  metaDescription?: string;
  image?: string;
  imageAlt?: string;
  icon?: string;
  isActive: boolean;
  sortOrder?: number;
  parentCategory?: {
    _id: string;
    name: string;
    slug: string;
  } | null;
  faqs?: {
    question: string;
    answer: string;
    isVisible: boolean;
    sortOrder: number;
  }[];
};

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

async function getCategoryBySlug(
  slug: string
): Promise<Category | null> {
  try {
    const response = await fetch(
      `${API_URL}/categories/${encodeURIComponent(slug)}`,
      {
        cache: "no-store",
      }
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(
        `Category API failed with status ${response.status}`
      );
    }

    const result = await response.json();

    if (!result.success || !result.data) {
      return null;
    }

    const category: Category = result.data;

    if (!category.isActive) {
      return null;
    }

    return category;
  } catch (error) {
    console.error("CATEGORY FETCH ERROR:", error);
    throw error;
  }
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;

  const category = await getCategoryBySlug(slug);

  if (!category) {
    return {
      title: "Category Not Found | Advixio360",
    };
  }

  return {
    title:
      category.metaTitle ||
      `${category.name} | Advixio360`,
    description:
      category.metaDescription ||
      category.shortDescription ||
      category.description ||
      "",
  };
}

export default async function CategoryPage({
  params,
}: Props) {
  const { slug } = await params;

  const category = await getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const formattedCategory = {
    ...category,
    description:
      category.shortDescription ||
      category.description ||
      category.longDescription ||
      "",
  };

  return (
    <main className="category-page">
      <CategoryHeader
        category={formattedCategory}
      />

      <div className="category-layout">
        <CategorySidebar />

        <CategoryGrid
          slug={category.slug}
        />
      </div>
    </main>
  );
}
