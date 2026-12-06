import Link from "next/link";

import { categories as staticCategories } from "@/data/categories";

const fallbackCategories = staticCategories.map((category) => ({
  id: category.id,
  name: category.name,
  slug: category.slug,
}));

export default function CategorySidebar({ activeSlug, categories }) {
  const list =
    Array.isArray(categories) && categories.length > 0
      ? categories
      : fallbackCategories;

  return (
    <aside className="products-sidebar desktop-products-sidebar">
      <div className="filter-box">
        <div className="filter-header">
          <h3>Browse Categories</h3>
        </div>

        <div className="filter-list category-sidebar-list">
          {list.map((category) => {
            const isActive = category.slug === activeSlug;
            const key = category._id || category.id || category.slug;

            return (
              <Link
                key={key}
                href={`/categories/${category.slug}`}
                className={
                  isActive
                    ? "category-sidebar-link active"
                    : "category-sidebar-link"
                }
                aria-current={isActive ? "page" : undefined}
              >
                {category.name}
              </Link>
            );
          })}
        </div>

        <Link href="/categories" className="view-more-filter">
          View All Categories →
        </Link>
      </div>

      <div className="filter-box category-help-card">
        <h3>Need help sourcing?</h3>

        <p>
          Tell us what you need and get quotes from relevant suppliers
          across India.
        </p>

        <Link href="/requirements" className="category-help-button">
          Post Buy Requirement
        </Link>

        <a
          href="mailto:support@advixio360.com"
          className="category-help-link"
        >
          support@advixio360.com
        </a>
      </div>
    </aside>
  );
}
