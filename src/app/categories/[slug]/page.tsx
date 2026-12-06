import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CategoryHeader from "@/components/categories/CategoryHeader";
import CategorySidebar from "@/components/categories/CategorySidebar";
import CategoryGrid from "@/components/categories/CategoryGrid";
import { categories as staticCategories } from "@/data/categories";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000/api"
).replace(/\/+$/, "");

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://advixio360.com"
).replace(/\/+$/, "");

const DEFAULT_OG_IMAGE = `${SITE_URL}/footerLogo.png`;

type CategoryFAQ = {
  _id?: string;
  question: string;
  answer: string;
  isVisible?: boolean;
  sortOrder?: number;
};

type Category = {
  _id?: string;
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
  faqs?: CategoryFAQ[];
};

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

type SidebarCategory = {
  _id?: string;
  id?: string | number;
  name: string;
  slug: string;
  isActive?: boolean;
  sortOrder?: number;
};

/* =====================================================
   HELPERS
===================================================== */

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

// Sidebar links come from the live category list so admin-created
// categories appear alongside the seeded ones.
async function getSidebarCategories(): Promise<SidebarCategory[]> {
  const fallback = staticCategories.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
  }));

  try {
    const response = await fetch(`${API_URL}/categories`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return fallback;
    }

    const result = await response.json();

    if (!result.success || !Array.isArray(result.data)) {
      return fallback;
    }

    const list = result.data
      .filter(
        (category: SidebarCategory) =>
          category &&
          category.isActive !== false &&
          typeof category.name === "string" &&
          category.name.trim() &&
          typeof category.slug === "string" &&
          category.slug.trim()
      )
      .map((category: SidebarCategory) => ({
        _id: category._id,
        id: category._id || category.slug,
        name: category.name.trim(),
        slug: category.slug.trim(),
        sortOrder: category.sortOrder ?? 0,
      }))
      .sort(
        (a: SidebarCategory, b: SidebarCategory) =>
          (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
      );

    return list.length > 0 ? list : fallback;
  } catch (error) {
    console.error("SIDEBAR CATEGORIES FETCH ERROR:", error);
    return fallback;
  }
}

function stripHtml(value = "") {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(value: string, maxLength = 160) {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength - 3).trimEnd()}...`;
}

function getVisibleFaqs(faqs: CategoryFAQ[] = []) {
  return faqs
    .filter(
      (faq) =>
        faq &&
        faq.isVisible !== false &&
        typeof faq.question === "string" &&
        faq.question.trim() &&
        typeof faq.answer === "string" &&
        stripHtml(faq.answer)
    )
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

function getAbsoluteImage(image?: string) {
  const value = image?.trim();
  if (!value) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_URL}${value.startsWith("/") ? "" : "/"}${value}`;
}

/* =====================================================
   SEO METADATA
===================================================== */

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  const canonicalUrl = `${SITE_URL}/categories/${encodeURIComponent(slug)}`;

  if (!category) {
    return {
      title: "Category Not Found | Advixio360",
      description:
        "The requested category could not be found on Advixio360.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const categoryName = category.name?.trim() || "Business Category";

  const title =
    category.metaTitle?.trim() ||
    `${categoryName} Suppliers, Manufacturers & Products | Advixio360`;

  const rawDescription =
    category.metaDescription?.trim() ||
    category.shortDescription?.trim() ||
    category.description?.trim() ||
    `Explore ${categoryName} products, manufacturers and suppliers on Advixio360.`;

  const description = truncate(stripHtml(rawDescription));

  const image = getAbsoluteImage(category.image);
  const imageAlt =
    category.imageAlt?.trim() || `${categoryName} on Advixio360`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "Advixio360",
      locale: "en_IN",
      type: "website",
      images: [
        {
          url: image,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

/* =====================================================
   PAGE
===================================================== */

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;

  const [category, sidebarCategories] = await Promise.all([
    getCategoryBySlug(slug),
    getSidebarCategories(),
  ]);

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

  const visibleFaqs = getVisibleFaqs(category.faqs);
  const longDescription = category.longDescription?.trim();

  const faqSchema =
    visibleFaqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: visibleFaqs.map((faq) => ({
            "@type": "Question",
            name: stripHtml(faq.question),
            acceptedAnswer: {
              "@type": "Answer",
              text: stripHtml(faq.answer),
            },
          })),
        }
      : null;

  return (
    <>
      <Navbar />

      <main className="products-page category-detail-page">
        {faqSchema ? (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c"),
            }}
          />
        ) : null}

        <CategoryHeader category={formattedCategory} />

        <section className="product-search-section">
          <form
            className="product-search-box"
            role="search"
            action="/products"
            method="get"
          >
            <input
              type="text"
              name="search"
              maxLength={100}
              placeholder={`Search products in ${category.name}...`}
              aria-label={`Search products in ${category.name}`}
            />

            <button type="submit">Search</button>
          </form>
        </section>

        <section className="products-section">
          <div className="products-toolbar">
            <div>
              <span className="products-toolbar-label">
                MARKETPLACE
              </span>
              <h2>Products in {category.name}</h2>
              <p>
                Discover products from verified suppliers across India.
              </p>
            </div>

            <Link
              href="/categories"
              className="category-detail-back"
            >
              ← All Categories
            </Link>
          </div>

          <div className="products-layout">
            <CategorySidebar
              activeSlug={category.slug}
              categories={sidebarCategories}
            />

            <div className="products-results">
              <CategoryGrid
                slug={category.slug}
                categoryName={category.name}
              />
            </div>
          </div>
        </section>

        {longDescription ? (
          <section
            className="category-long-description"
            aria-labelledby="category-long-description-heading"
          >
            <div className="category-content-inner">
              <h2 id="category-long-description-heading">
                About {category.name}
              </h2>

              <div
                className="category-rich-text"
                dangerouslySetInnerHTML={{ __html: longDescription }}
              />
            </div>
          </section>
        ) : null}

        {visibleFaqs.length > 0 ? (
          <section
            className="category-faq"
            aria-labelledby="category-faq-heading"
          >
            <div className="category-content-inner">
              <h2 id="category-faq-heading">
                Frequently Asked Questions
              </h2>

              <div className="category-faq-list">
                {visibleFaqs.map((faq, index) => (
                  <details
                    className="category-faq-item"
                    key={faq._id || `${faq.question}-${index}`}
                  >
                    <summary className="category-faq-question">
                      <span>{stripHtml(faq.question)}</span>
                      <span
                        className="category-faq-icon"
                        aria-hidden="true"
                      >
                        +
                      </span>
                    </summary>

                    <div
                      className="category-faq-answer"
                      dangerouslySetInnerHTML={{ __html: faq.answer }}
                    />
                  </details>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section className="supplier-cta">
          <div className="supplier-cta-content">
            <div className="supplier-cta-icon" aria-hidden="true">
              🏭
            </div>

            <div className="supplier-cta-text">
              <span>GROW YOUR BUSINESS</span>
              <h2>Are You a Supplier?</h2>
              <p>
                List your products in {category.name} and connect with
                buyers looking for what you offer.
              </p>

              <div className="supplier-cta-points">
                <span>✓ Reach new buyers</span>
                <span>✓ Showcase your products</span>
                <span>✓ Get business enquiries</span>
              </div>
            </div>

            <div className="supplier-cta-action">
              <Link
                href="/register"
                className="supplier-primary-button"
              >
                Become a Supplier
              </Link>
              <Link
                href="/dashboard"
                className="supplier-secondary-button"
              >
                Manage Products
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
