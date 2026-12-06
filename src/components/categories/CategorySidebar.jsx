import Link from "next/link";

import { categories } from "@/data/categories";

export default function CategorySidebar({ activeSlug }) {
  return (
    <aside className="products-sidebar desktop-products-sidebar">
      <div className="filter-box">
        <div className="filter-header">
          <h3>Browse Categories</h3>
        </div>

        <div className="filter-list category-sidebar-list">
          {categories.map((category) => {
            const isActive = category.slug === activeSlug;

            return (
              <Link
                key={category.id}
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
