
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

const ITEMS_PER_PAGE = 10;

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const icons = [
  "⚙", "🚗", "⚡", "🏗", "🔧", "🛡", "🌾", "🏭", "📦", "🧪",
  "⚕", "🧵", "◈", "▣", "⚒", "◉", "◌", "❄", "🏗", "🔬",
  "☀", "🔋", "💻", "📡", "▤", "▦", "⌂", "◈", "◉", "◍",
  "▣", "✦", "♻", "⛏", "◉", "♻", "▤", "◇", "◆", "▥",
  "▰", "▤", "⚕", "✦", "◇", "♟", "⚽", "▣", "⌁", "⚙",
];

type Category = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  image?: string;
  icon?: string;
  isActive: boolean;
  sortOrder?: number;
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // =====================================
  // FETCH CATEGORIES FROM BACKEND
  // =====================================
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/categories`, {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error(`API Error: ${response.status}`);
        }

        const result = await response.json();

        if (!result.success || !Array.isArray(result.data)) {
          throw new Error("Invalid categories API response");
        }

        const activeCategories: Category[] = result.data
          .filter((category: Category) => category.isActive)
          .sort(
            (a: Category, b: Category) =>
              (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
          );

        setCategories(activeCategories);
      } catch (err) {
        console.error("CATEGORIES FETCH ERROR:", err);
        setError(
          "Unable to load categories. Please try again later."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  // =====================================
  // SEARCH FILTER
  // =====================================
  const filteredCategories = categories.filter((category) =>
    category.name
      .toLowerCase()
      .includes(search.toLowerCase().trim())
  );

  // =====================================
  // PAGINATION
  // =====================================
  const totalPages = Math.ceil(
    filteredCategories.length / ITEMS_PER_PAGE
  );

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  const paginatedCategories = filteredCategories.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE
  );

  return (
    <>
      <Navbar />

      <main className="categories-page">
        {/* HERO */}
        <section className="categories-hero">
          <div className="categories-hero-content">
            <div className="categories-breadcrumb">
              <Link href="/">Home</Link>
              <span>/</span>
              <span>Categories</span>
            </div>

            <span className="categories-eyebrow">
              ADVIXIO MARKETPLACE
            </span>

            <h1>
              Explore Products by <span>Category</span>
            </h1>

            <p>
              Discover products, manufacturers, suppliers and business
              solutions across multiple industries.
            </p>

            {/* SEARCH */}
            <div className="category-search">
              <span className="category-search-icon">⌕</span>

              <input
                type="text"
                placeholder="Search categories..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
              />

              <button type="button">Search</button>
            </div>

            {/* HERO STATS */}
            <div className="category-hero-stats">
              <div>
                <strong>{categories.length}+</strong>
                <span>Categories</span>
              </div>

              <div>
                <strong>10K+</strong>
                <span>Products</span>
              </div>

              <div>
                <strong>5K+</strong>
                <span>Suppliers</span>
              </div>
            </div>
          </div>
        </section>

        {/* POPULAR CATEGORIES */}
        {/* 
        <section className="popular-category-section">
          <div className="category-section-header">
            <div>
              <span className="section-label">MOST SEARCHED</span>
              <h2>Popular Categories</h2>
              <p>
                Explore some of the most popular business categories
                on Advixio.
              </p>
            </div>

            <span className="category-count">
              {categories.length} Categories
            </span>
          </div>

          <div className="popular-category-grid">
            {filteredCategories.slice(0, 8).map((category, index) => (
              <Link
                href={`/categories/${category.slug}`}
                key={category._id}
                className="popular-category-card"
              >
                <div className="popular-icon">
                  {category.icon || icons[index % icons.length]}
                </div>

                <div>
                  <h3>{category.name}</h3>
                  <p>Explore products</p>
                </div>

                <span className="category-arrow">→</span>
              </Link>
            ))}
          </div>
        </section>
        */}

        {/* ALL CATEGORIES */}
        <section className="all-categories-section">
          <div className="category-section-header">
            <div>
              <span className="section-label">
                BROWSE INDUSTRIES
              </span>

              <h2>All Categories</h2>

              <p>
                Find the right products and suppliers for your
                business requirements.
              </p>
            </div>

            {/* CATEGORY RESULT COUNT */}
            <div className="category-result-count">
              Showing{" "}
              <strong>
                {loading || error
                  ? 0
                  : filteredCategories.length === 0
                    ? 0
                    : startIndex + 1}
                {" - "}
                {loading || error
                  ? 0
                  : Math.min(
                      startIndex + ITEMS_PER_PAGE,
                      filteredCategories.length
                    )}
              </strong>{" "}
              of{" "}
              <strong>
                {loading || error
                  ? 0
                  : filteredCategories.length}
              </strong>{" "}
              categories
            </div>
          </div>

          {/* LOADING */}
          {loading && (
            <div className="category-no-results">
              Loading categories...
            </div>
          )}

          {/* API ERROR */}
          {!loading && error && (
            <div className="category-no-results">
              {error}
            </div>
          )}

          {/* CATEGORY GRID */}
          {!loading && !error && (
            <div className="categories-grid">
              {paginatedCategories.map((category, index) => (
                <Link
                  href={`/products?category=${encodeURIComponent(
                    category.slug
                  )}`}
                  key={category._id}
                  className="category-card"
                >
                  <div className="category-card-top">
                    <div className="category-icon">
                      {category.icon ||
                        icons[
                          (startIndex + index) % icons.length
                        ]}
                    </div>

                    <span className="category-number">
                      {String(
                        startIndex + index + 1
                      ).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="category-card-content">
                    <h3>{category.name}</h3>

                    <p>
                      {category.shortDescription ||
                        category.description ||
                        "Explore products and suppliers in this category."}
                    </p>
                  </div>

                  <div className="category-card-footer">
                    <span>Explore Category</span>

                    <span className="category-card-arrow">
                      →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* NO RESULTS */}
          {!loading &&
            !error &&
            filteredCategories.length === 0 && (
              <div className="category-no-results">
                No categories found for "{search}"
              </div>
            )}

          {/* PAGINATION */}
          {!loading &&
            !error &&
            filteredCategories.length > 0 &&
            totalPages > 1 && (
              <div className="category-pagination">
                <p className="pagination-info">
                  Showing{" "}
                  <strong>{startIndex + 1}</strong>
                  {" - "}
                  <strong>
                    {Math.min(
                      startIndex + ITEMS_PER_PAGE,
                      filteredCategories.length
                    )}
                  </strong>
                  {" of "}
                  <strong>{filteredCategories.length}</strong>{" "}
                  categories
                </p>

                <div className="pagination-controls">
                  {/* PREVIOUS */}
                  <button
                    type="button"
                    className="pagination-button"
                    disabled={currentPage === 1}
                    onClick={() =>
                      setCurrentPage((prev) =>
                        Math.max(prev - 1, 1)
                      )
                    }
                  >
                    ← Previous
                  </button>

                  {/* PAGE NUMBERS */}
                  {Array.from(
                    { length: totalPages },
                    (_, index) => index + 1
                  ).map((page) => (
                    <button
                      type="button"
                      key={page}
                      className={`pagination-button ${
                        currentPage === page ? "active" : ""
                      }`}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  ))}

                  {/* NEXT */}
                  <button
                    type="button"
                    className="pagination-button"
                    disabled={currentPage === totalPages}
                    onClick={() =>
                      setCurrentPage((prev) =>
                        Math.min(prev + 1, totalPages)
                      )
                    }
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
        </section>

        {/* SUPPLIER CTA */}
        <section className="category-supplier-cta">
          <div className="supplier-cta-content">
            <div className="supplier-cta-icon">◈</div>

            <div>
              <span className="section-label">
                FOR BUSINESS
              </span>

              <h2>
                Are you a Manufacturer or Supplier?
              </h2>

              <p>
                List your products on Advixio and connect with
                buyers looking for products and services like yours.
              </p>
            </div>

            <div className="supplier-cta-actions">
              <Link
                href="/register"
                className="supplier-primary-button"
              >
                Become a Supplier
              </Link>

              <Link
                href="/products"
                className="supplier-secondary-button"
              >
                Explore Products →
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
