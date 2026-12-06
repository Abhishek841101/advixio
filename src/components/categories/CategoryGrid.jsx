"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import ProductGrid from "@/components/products/ProductGrid";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000/api"
).replace(/\/+$/, "");

const SKELETON_COUNT = 6;

export default function CategoryGrid({ slug }) {
  const [products, setProducts] = useState([]);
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

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/products/category/${encodeURIComponent(slug)}`,
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error(
            `Products API failed: ${response.status}`
          );
        }

        const result = await response.json();

        if (!result.success) {
          throw new Error(
            result.message || "Failed to load products"
          );
        }

        if (cancelled) return;

        setProducts(
          Array.isArray(result.data) ? result.data : []
        );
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
