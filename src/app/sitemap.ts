
import type { MetadataRoute } from "next";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://advixio360.com"
).replace(/\/+$/, "");

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

type SitemapItem = {
  slug?: string;
  _id?: string;
  id?: string;
  updatedAt?: string;
  createdAt?: string;
  isActive?: boolean;
  status?: string;
  published?: boolean;
  isPublished?: boolean;
};

function getLastModified(item?: SitemapItem): Date {
  const value = item?.updatedAt || item?.createdAt;

  if (value) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date;
  }

  return new Date();
}

function isPublicItem(item: SitemapItem): boolean {
  if (item.isActive === false) return false;
  if (item.published === false) return false;
  if (item.isPublished === false) return false;

  if (
    typeof item.status === "string" &&
    ["draft", "inactive", "deleted", "rejected", "pending"].includes(
      item.status.toLowerCase()
    )
  ) {
    return false;
  }

  return true;
}

function extractItems(result: unknown): SitemapItem[] {
  if (Array.isArray(result)) {
    return result as SitemapItem[];
  }

  if (!result || typeof result !== "object") {
    return [];
  }

  const data = result as Record<string, unknown>;

  const keys = [
    "products",
    "categories",
    "suppliers",
    "blogs",
    "services",
    "items",
  ];

  for (const key of keys) {
    if (Array.isArray(data[key])) {
      return data[key] as SitemapItem[];
    }
  }

  if (Array.isArray(data.data)) {
    return data.data as SitemapItem[];
  }

  if (data.data && typeof data.data === "object") {
    const nested = data.data as Record<string, unknown>;

    for (const key of keys) {
      if (Array.isArray(nested[key])) {
        return nested[key] as SitemapItem[];
      }
    }
  }

  return [];
}

async function fetchItems(
  endpoint: string
): Promise<SitemapItem[]> {
  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      next: { revalidate: 3600 },
    });

    if (!response.ok) {
      console.error(
        `Sitemap fetch failed: ${endpoint} (HTTP ${response.status})`
      );
      return [];
    }

    const result: unknown = await response.json();

    return extractItems(result).filter(
      (item) =>
        typeof item.slug === "string" &&
        item.slug.trim().length > 0 &&
        isPublicItem(item)
    );
  } catch (error) {
    console.error(`Sitemap fetch error: ${endpoint}`, error);
    return [];
  }
}

async function fetchAllProducts(): Promise<SitemapItem[]> {
  const all: SitemapItem[] = [];
  const maxPages = 200;
  try {
    for (let page = 1; page <= maxPages; page++) {
      const response = await fetch(
        `${API_URL}/products?view=full&limit=100&page=${page}`,
        { next: { revalidate: 3600 } }
      );
      if (!response.ok) {
        console.error(`Sitemap products fetch failed (HTTP ${response.status})`);
        return all;
      }
      const result: unknown = await response.json();
      const items = extractItems(result).filter(
        (item) =>
          typeof item.slug === "string" &&
          item.slug.trim().length > 0 &&
          isPublicItem(item)
      );
      all.push(...items);

      const data = result as Record<string, unknown>;
      const pages =
        typeof data?.pages === "number"
          ? data.pages
          : typeof (data?.data as Record<string, unknown> | undefined)?.pages === "number"
            ? ((data.data as Record<string, unknown>).pages as number)
            : undefined;
      if (typeof pages === "number") {
        if (page >= pages) break;
      } else {
        // Older backend without pagination: single response contains all products.
        break;
      }
    }
  } catch (error) {
    console.error("Sitemap products fetch error:", error);
    // Return whatever we collected; caller keeps static routes.
  }
  return all;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  // STATIC ROUTES
  const staticRoutes = [
    { route: "", priority: 1.0 },
    { route: "/about", priority: 0.6 },
    { route: "/contact", priority: 0.7 },
    { route: "/products", priority: 0.9 },
    { route: "/categories", priority: 0.8 },
    { route: "/suppliers", priority: 0.8 },
    { route: "/blogs", priority: 0.8 },
  ];

  const staticPages: MetadataRoute.Sitemap =
    staticRoutes.map(({ route, priority }) => ({
      url: `${SITE_URL}${route}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority,
    }));

  // FETCH DYNAMIC DATA
  const [products, categories, suppliers, blogs] =
    await Promise.all([
      fetchAllProducts(),
      fetchItems("/categories"),
      fetchItems("/suppliers"),
      fetchItems("/blogs"),
    ]);

  // PRODUCT PAGES
  const productPages: MetadataRoute.Sitemap =
    products.map((product) => ({
      url: `${SITE_URL}/products/${encodeURIComponent(
        product.slug!
      )}`,
      lastModified: getLastModified(product),
      changeFrequency: "daily",
      priority: 0.8,
    }));

  // CATEGORY PAGES
  const categoryPages: MetadataRoute.Sitemap =
    categories.map((category) => ({
      url: `${SITE_URL}/categories/${encodeURIComponent(
        category.slug!
      )}`,
      lastModified: getLastModified(category),
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  // SUPPLIER PROFILE PAGES
  // New URL: /suppliers/khushi-enterprises
  const supplierPages: MetadataRoute.Sitemap =
    suppliers.map((supplier) => ({
      url: `${SITE_URL}/suppliers/${encodeURIComponent(
        supplier.slug!
      )}`,
      lastModified: getLastModified(supplier),
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  // BLOG PAGES
  const blogPages: MetadataRoute.Sitemap =
    blogs.map((blog) => ({
      url: `${SITE_URL}/blogs/${encodeURIComponent(
        blog.slug!
      )}`,
      lastModified: getLastModified(blog),
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  // COMBINE ALL URLS
  // Old nested supplier URLs are intentionally removed.
  const allPages = [
    ...staticPages,
    ...productPages,
    ...categoryPages,
    ...supplierPages,
    ...blogPages,
  ];

  // REMOVE DUPLICATE URLS
  return Array.from(
    new Map(
      allPages.map((page) => [page.url, page])
    ).values()
  );
}
