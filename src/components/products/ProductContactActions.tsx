"use client";

import type { ReactNode } from "react";

import type { ContactSource } from "@/lib/contact";

export type TrackedProduct = {
  id?: string | null;
  name?: string | null;
  category?: string | null;
  slug?: string | null;
};

type TrackedContactLinkProps = {
  channel: "whatsapp" | "call";
  href: string;
  className?: string;
  ariaLabel?: string;
  product: TrackedProduct;
  contactSource: ContactSource;
  children: ReactNode;
};

type ContactClickEvent = {
  event: "whatsapp_click" | "call_click";
  product_id: string;
  product_name: string;
  product_category: string;
  product_slug: string;
  contact_source: ContactSource;
};

function trackContactClick(payload: ContactClickEvent) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const target = window as Window & {
      dataLayer?: ContactClickEvent[];
    };

    target.dataLayer = target.dataLayer || [];
    target.dataLayer.push(payload);
  } catch {
    // Analytics must never block or delay the navigation.
  }
}

/**
 * A real anchor with a click handler that pushes a GTM event. Navigation is
 * never prevented, so WhatsApp and phone links keep working normally.
 */
export default function TrackedContactLink({
  channel,
  href,
  className,
  ariaLabel,
  product,
  contactSource,
  children,
}: TrackedContactLinkProps) {
  const isWhatsApp = channel === "whatsapp";

  return (
    <a
      href={href}
      className={className}
      aria-label={ariaLabel}
      target={isWhatsApp ? "_blank" : undefined}
      rel={isWhatsApp ? "noopener noreferrer" : undefined}
      onClick={() => {
        trackContactClick({
          event: isWhatsApp ? "whatsapp_click" : "call_click",
          product_id: product.id?.trim() || product.slug?.trim() || "",
          product_name: product.name?.trim() || "",
          product_category: product.category?.trim() || "",
          product_slug: product.slug?.trim() || "",
          contact_source: contactSource,
        });
      }}
    >
      {children}
    </a>
  );
}
