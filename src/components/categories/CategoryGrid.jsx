"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import ProductGrid from "@/components/products/ProductGrid";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000/api"
).replace(/\/+$/, "");

const SKELETON_COUNT = 6;
const FALLBACK_COUNT = 8;

// Category listings read oldest-first: first uploaded products appear
// first, most recently added products appear last.
function sortOldestFirst(list) {
  return [...list].sort((a, b) => {
    const aTime = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bTime = b?.createdAt ? new Date(b.createdAt).getTime() : 0;

    if (aTime !== bTime) return aTime - bTime;

    return String(a?._id || "").localeCompare(String(b?._id || ""));
  });
}

export default function CategoryGrid({ slug, categoryName }) {
  const [products, setProducts] = useState([]);
  const [isFallback, setIsFallback] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!slug) {
      setError("Category slug missing");
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchJson = async (url, label) => {
      const response = await fetch(url, { cache: "no-store" });

      if (!response.ok) {
        throw new Error(`${label} API failed: ${response.status}`);
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(
          result.message || `Failed to load ${label.toLowerCase()}`
        );
      }

      return Array.isArray(result.data) ? result.data : [];
    };

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");
        setIsFallback(false);

        const categoryProducts = await fetchJson(
          `${API_URL}/products/category/${encodeURIComponent(slug)}`,
          "Products"
        );

        if (cancelled) return;

        if (categoryProducts.length > 0) {
          setProducts(sortOldestFirst(categoryProducts));
          return;
        }

        // Keep every category page useful: when the category has no
        // listings, show marketplace products instead of an empty
        // results panel. These follow the same oldest-first order as
        // category listings.
        try {
          const popular = await fetchJson(
            `${API_URL}/products?view=card&limit=${FALLBACK_COUNT}&sort=oldest`,
            "Popular products"
          );

          if (cancelled) return;

          setProducts(
            sortOldestFirst(popular).slice(0, FALLBACK_COUNT)
          );
          setIsFallback(popular.length > 0);
        } catch (fallbackError) {
          if (cancelled) return;

          console.error(
            "Popular products fetch error:",
            fallbackError
          );
          setProducts([]);
        }
      } catch (err) {
        if (cancelled) return;

        console.error("Products fetch error:", err);
        setProducts([]);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load products"
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchProducts();

    return () => {
      cancelled = true;
    };
  }, [slug, reloadKey]);

  if (loading) {
    return (
      <div
        className="category-products-state"
        aria-busy="true"
        aria-label="Loading products"
      >
        <div className="category-product-skeletons">
          {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
            <div
              className="category-product-skeleton"
              key={`skeleton-${index}`}
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="no-products">
        <div className="no-products-icon" aria-hidden="true">
          ⚠️
        </div>
        <h3>Unable to load products</h3>
        <p>{error}</p>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
        >
          Retry
        </button>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="no-products">
        <div className="no-products-icon" aria-hidden="true">
          🔎
        </div>
        <h3>No products listed yet</h3>
        <p>
          Be the first to list a product in this category, or post
          your requirement to receive quotes from relevant suppliers.
        </p>

        <div className="category-empty-actions">
          <Link href="/requirements">Post Buy Requirement</Link>
          <Link href="/products">Browse All Products</Link>
        </div>
      </div>
    );
  }

  if (isFallback) {
    return (
      <div className="category-products-panel">
        <div className="category-results-meta">
          <span>Popular on Advixio360</span>
        </div>

        <p className="category-fallback-note">
          No products are listed in {categoryName || "this category"}{" "}
          yet. Explore popular products from other categories, or post
          your requirement to get matched with relevant suppliers.
        </p>

        <ProductGrid products={products} />

        <div className="category-empty-actions category-fallback-actions">
          <Link href="/requirements">Post Buy Requirement</Link>
          <Link href="/products">Browse All Products</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="category-products-panel">
      <div className="category-results-meta">
        <span>
          {products.length}{" "}
          {products.length === 1 ? "product" : "products"}
        </span>
      </div>

      <ProductGrid products={products} />
    </div>
  );
}
