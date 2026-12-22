
"use client";

import Link from "next/link";
import { useState } from "react";

import TrackedContactLink from "@/components/products/ProductContactActions";
import {
  buildProductUrl,
  buildTelUrl,
  buildWhatsAppUrl,
  getContactNumbers,
} from "@/lib/contact";
import { cloudinarySrcSet, cloudinaryUrl } from "@/lib/cloudinary";

function formatPhoneNumber(number) {
  if (!number) return "";

  if (number.startsWith("91") && number.length === 12) {
    return `+91 ${number.slice(2, 7)} ${number.slice(7)}`;
  }

  return `+${number}`;
}

export default function ProductCard({ product }) {
  const [favorite, setFavorite] = useState(false);

  if (!product) return null;

  const slug = product.slug || product._id;
  const productUrl = `/products/${encodeURIComponent(slug)}`;

  const images = [
    ...(Array.isArray(product.images) ? product.images : []),
    product.image,
  ].filter(
    (image, index, array) =>
      typeof image === "string" &&
      image.trim() !== "" &&
      array.indexOf(image) === index
  );

  const currentImage =
    images.length > 0
      ? images[0]
      : "/products/product-placeholder.jpg";

  const supplierName =
    product.seller?.companyName?.trim() ||
    product.companyName?.trim() ||
    product.seller?.name?.trim() ||
    "Supplier";

  // Prefer live supplier profile location over product snapshot.
  const city = product.seller?.city || product.location?.city;
  const state = product.seller?.state || product.location?.state;
  const location = [city, state].filter(Boolean).join(", ");

  const hasPrice =
    product.price !== undefined &&
    product.price !== null &&
    String(product.price).trim() !== "";

  const price =
    hasPrice && Number.isFinite(Number(product.price))
      ? `₹${Number(product.price).toLocaleString("en-IN")}`
      : "Price on Request";

  const unit = product.unit || "Piece";

  const minimumOrder =
    product.minimumOrder ||
    product.minOrderQuantity ||
    product.minimumOrderQuantity ||
    1;

  const category =
    product.subcategory ||
    product.category?.name ||
    "Industrial Product";

  // Card view omits supplier phone; Call/WhatsApp use the default site number here.
  // The product detail page resolves the supplier's real number.
  const contact = getContactNumbers(product, null);
  const callUrl = buildTelUrl(contact.call);
  const displayPhone = formatPhoneNumber(contact.call);
  const whatsappUrl = buildWhatsAppUrl({
    number: contact.whatsapp,
    product,
    productUrl: buildProductUrl(slug),
  });

  return (
    <article className="adv-product-card">
      <div className="adv-gallery">
        <Link
          href={productUrl}
          className="adv-product-image-link"
          aria-label={`View ${product.name || "product"}`}
        >
          <div className="adv-product-image">
            <img
              src={cloudinaryUrl(currentImage, { width: 480 })}
              srcSet={cloudinarySrcSet(currentImage, [240, 480, 720]) || undefined}
              sizes="(max-width: 640px) 48vw, (max-width: 1024px) 32vw, 320px"
              alt={product.name || "Product"}
              loading="lazy"
              decoding="async"
              width={480}
              height={360}
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = "/products/product-placeholder.jpg";
              }}
            />
          </div>
        </Link>

        <Link
          href={productUrl}
          className="adv-image-details"
          aria-label={`View details for ${product.name || "product"}`}
        >
          View Details
          <span aria-hidden="true">↗</span>
        </Link>

        <button
          type="button"
          className={`adv-favorite ${favorite ? "is-favorite" : ""}`}
          onClick={() => setFavorite((previous) => !previous)}
          aria-label={
            favorite ? "Remove favorite" : "Add to favorites"
          }
          aria-pressed={favorite}
        >
          <svg
            viewBox="0 0 24 24"
            width="21"
            height="21"
            fill={favorite ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
          </svg>
        </button>
      </div>

      <div className="adv-product-content">
        <span className="adv-product-category">
          {category}
        </span>

        <Link
          href={productUrl}
          className="adv-product-title-link"
        >
          <h2 className="adv-product-title">
            {product.name || "Unnamed Product"}
          </h2>
        </Link>

        <div className="adv-price-order-row">
          <div className="adv-product-price">
            <strong>{price}</strong>
            <span>/ {unit}</span>
          </div>

          <div className="adv-min-order">
            <span className="adv-min-order-label">
              Min. Order
            </span>
            <strong>
              {minimumOrder} {unit}
            </strong>
          </div>
        </div>

        <div className="adv-product-meta">
          <div className="adv-product-meta-row">
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <rect x="3" y="7" width="18" height="14" rx="1" />
              <path d="M8 21V3h8v18M6 11h2m-2 4h2m8-4h2m-2 4h2M10 7h4" />
            </svg>

            <span>{supplierName}</span>
          </div>
        </div>

        <div className="adv-product-actions">
          <TrackedContactLink
            channel="call"
            href={callUrl}
            className="adv-call-button"
            ariaLabel={`Call ${supplierName} about ${product.name} at ${displayPhone}`}
            product={{
              id: product._id,
              name: product.name,
              category,
              slug,
            }}
            contactSource={contact.source}
          >
            <svg
              viewBox="0 0 24 24"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.08 9.92a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.57 2.8.69a2 2 0 0 1 1.74 2.03Z" />
            </svg>
            Call
          </TrackedContactLink>

          <TrackedContactLink
            channel="whatsapp"
            href={whatsappUrl}
            className="adv-whatsapp-button"
            ariaLabel={`Chat on WhatsApp about ${product.name} with ${supplierName}`}
            product={{
              id: product._id,
              name: product.name,
              category,
              slug,
            }}
            contactSource={contact.source}
          >
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
            </svg>
            WhatsApp
          </TrackedContactLink>
        </div>
      </div>
    </article>
  );
}
