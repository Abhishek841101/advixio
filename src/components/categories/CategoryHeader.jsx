import Link from "next/link";

export default function CategoryHeader({ category }) {
  const heading = category.h1Heading?.trim() || category.name;
  const description =
    category.shortDescription?.trim() || category.description?.trim() || "";

  const image = category.image?.trim() || "/products/banner-1.jpg";
  const imageAlt =
    category.imageAlt?.trim() ||
    `${category.name} suppliers and products on Advixio360`;

  return (
    <section className="products-hero category-detail-hero">
      <div className="products-hero-content">
        <div className="products-hero-text">
          <nav
            className="category-detail-breadcrumb"
            aria-label="Breadcrumb"
          >
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/categories">Categories</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{category.name}</span>
          </nav>

          <span className="products-hero-label">CATEGORY</span>

          <h1>{heading}</h1>

          {description ? <p>{description}</p> : null}

          <div className="category-detail-actions">
            <Link href="/requirements" className="hero-product-button">
              Post Buy Requirement
            </Link>

            <Link href="/products" className="category-detail-secondary">
              Browse All Products
            </Link>
          </div>
        </div>

        <div className="products-hero-image">
          <img src={image} alt={imageAlt} />
        </div>
      </div>
    </section>
  );
}
