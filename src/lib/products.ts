export type ProductCardItem = {
  _id: string;
  name: string;
  slug: string;
  shortDescription?: string;
  price?: number;
  unit?: string;
  images?: string[];
  createdAt?: string;
  category?: { name?: string; slug?: string } | null;
  companyName?: string;
  location?: { city?: string; state?: string };
  seller?: {
    companyName?: string;
    name?: string;
    city?: string;
    state?: string;
  } | null;
  isFeatured?: boolean;
};

export type ProductsApiResponse<T = ProductCardItem> = {
  success?: boolean;
  data?: T[];
  total?: number;
  page?: number;
  pages?: number;
  count?: number;
  message?: string;
};

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");

type FetchProductsOptions = {
  page?: number;
  limit?: number;
  view?: "card" | "full";
  sort?: "newest" | "oldest" | "popular";
  search?: string;
  category?: string;
  location?: string;
  subcategory?: string;
  brand?: string;
  revalidate?: number;
  cache?: RequestCache;
  signal?: AbortSignal;
};

export function buildProductsUrl(options: FetchProductsOptions = {}): string {
  const params = new URLSearchParams();
  if (options.view) params.set("view", options.view);
  if (options.sort) params.set("sort", options.sort);
  if (options.page) params.set("page", String(options.page));
  if (options.limit) params.set("limit", String(options.limit));
  if (options.search) params.set("search", options.search);
  if (options.category) params.set("category", options.category);
  if (options.location) params.set("location", options.location);
  if (options.subcategory) params.set("subcategory", options.subcategory);
  if (options.brand) params.set("brand", options.brand);
  const qs = params.toString();
  return `${API_URL}/products${qs ? `?${qs}` : ""}`;
}

export async function fetchProducts<T = ProductCardItem>(
  options: FetchProductsOptions = {}
): Promise<ProductsApiResponse<T>> {
  const url = buildProductsUrl(options);
  const response = await fetch(url, {
    method: "GET",
    cache: options.cache ?? (options.revalidate ? "force-cache" : "no-store"),
    ...(options.revalidate ? { next: { revalidate: options.revalidate } } : {}),
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(`Products request failed (${response.status})`);
  }

  const result = (await response.json()) as ProductsApiResponse<T>;
  return {
    ...result,
    data: Array.isArray(result?.data) ? result.data : [],
  };
}

// Small client-side in-flight cache (dedupes parallel callers in the browser).
const inflight = new Map<string, Promise<ProductsApiResponse<unknown>>>();
const valueCache = new Map<string, { at: number; data: ProductsApiResponse<unknown> }>();

export async function fetchProductsCached<T = ProductCardItem>(
  options: FetchProductsOptions & { ttlMs?: number } = {}
): Promise<ProductsApiResponse<T>> {
  const { ttlMs = 30000, ...rest } = options;
  const key = buildProductsUrl(rest);
  const now = Date.now();
  const cached = valueCache.get(key);
  if (cached && now - cached.at < ttlMs) return cached.data as ProductsApiResponse<T>;

  const existing = inflight.get(key);
  if (existing) return existing as Promise<ProductsApiResponse<T>>;

  const promise = fetchProducts<T>(rest)
    .then((data) => {
      valueCache.set(key, { at: Date.now(), data: data as ProductsApiResponse<unknown> });
      inflight.delete(key);
      return data;
    })
    .catch((err) => {
      inflight.delete(key);
      throw err;
    });

  inflight.set(key, promise as Promise<ProductsApiResponse<unknown>>);
  return promise;
}
