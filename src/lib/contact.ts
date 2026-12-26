// +91 is the Indian country code. Every public Call/WhatsApp CTA uses this number,
// regardless of whether a supplier phone is available.
export const DEFAULT_CONTACT = "918530955850";

export type ContactSource = "supplier" | "default";

export type ContactProduct = {
  name?: string | null;
  slug?: string | null;
  price?: number | string | null;
  unit?: string | null;
  category?: {
    name?: string | null;
  } | null;
};

export type ContactNumbers = {
  whatsapp: string;
  call: string;
  source: ContactSource;
};

export type WhatsAppUrlOptions = {
  product: ContactProduct;
  productUrl: string;
};

/**
 * Normalises a phone number to digits only, including the country code.
 *
 * Mirrors the backend rules: strips spaces, dashes, brackets and a leading
 * "+"; a bare 10-digit Indian mobile number (starting 6-9) gets "91"
 * prepended; anything that is not 11-15 digits becomes an empty string.
 */
export function normalizePhone(input: unknown): string {
  let value = String(input ?? "").trim();

  // Strip spaces, dashes and brackets.
  value = value.replace(/[\s\-()[\]{}]/g, "");

  // Strip a leading "+", if any.
  value = value.replace(/^\+/, "");

  // Anything left that is not a digit makes the value invalid.
  if (!/^\d+$/.test(value)) {
    return "";
  }

  if (value.length === 10 && /^[6-9]/.test(value)) {
    value = `91${value}`;
  }

  if (value.length < 11 || value.length > 15) {
    return "";
  }

  return value;
}

/**
 * Resolves the number used by all public Call and WhatsApp buttons.
 *
 * Supplier and site-settings numbers are never used; every CTA points to the
 * Advixio360 contact number (+918530955850).
 */
export function getContactNumbers(): ContactNumbers {
  return {
    whatsapp: DEFAULT_CONTACT,
    call: DEFAULT_CONTACT,
    source: "default",
  };
}

function formatPriceLine(product: ContactProduct): string {
  const rawPrice = product.price;

  const hasPrice =
    rawPrice !== null &&
    rawPrice !== undefined &&
    String(rawPrice).trim() !== "" &&
    Number.isFinite(Number(rawPrice));

  if (!hasPrice) {
    return "Price on request";
  }

  const price = `₹${Number(rawPrice).toLocaleString("en-IN")}`;
  const unit = product.unit?.trim();

  return unit ? `${price} / ${unit}` : price;
}

/**
 * Builds a wa.me link with the standard Advixio360 product enquiry message.
 */
export function buildWhatsAppUrl({
  product,
  productUrl,
}: WhatsAppUrlOptions): string {
  const contactNumber = DEFAULT_CONTACT;

  const productName = product.name?.trim() || "Product";
  const category = product.category?.name?.trim();

  const lines = [
    "Hello Advixio360,",
    "I am interested in this product:",
    `*Product:* ${productName}`,
    `*Price:* ${formatPriceLine(product)}`,
  ];

  if (category) {
    lines.push(`*Category:* ${category}`);
  }

  lines.push(
    `*Product link:* ${productUrl}`,
    "Please share the latest price and details."
  );

  return `https://wa.me/${contactNumber}?text=${encodeURIComponent(
    lines.join("\n")
  )}`;
}

/**
 * Reads the logged-in supplier's company name from local storage.
 */
export function getStoredSupplierName(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = window.localStorage.getItem("advixio_user");
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { companyName?: string; name?: string };
    return parsed.companyName || parsed.name || "";
  } catch {
    return "";
  }
}

/**
 * Builds the standard message used when staff contact a buyer from the CRM.
 */
export function buildBuyerWhatsAppMessage({
  buyerName,
  supplierName,
  productName,
  city,
}: {
  buyerName: string;
  supplierName?: string;
  productName?: string;
  city?: string;
}): string {
  const name = String(buyerName || "there").trim() || "there";
  const company = String(supplierName || "").trim();
  const product = String(productName || "").trim();
  const location = String(city || "").trim();

  const identity = company
    ? `I'm from ${company}, which is listed on Advixio360.`
    : "I'm reaching out from Advixio360.";

  const context = [product && `for ${product}`, location && `in ${location}`]
    .filter(Boolean)
    .join(" ");

  const subject = context
    ? `Regarding your requirement ${context}.`
    : "Regarding your enquiry on Advixio360.";

  return `Hello ${name}, ${identity} ${subject}`;
}

/**
 * Builds a `tel:` link for the Advixio360 contact number.
 */
export function buildTelUrl(): string {
  return `tel:+${DEFAULT_CONTACT}`;
}

/**
 * Absolute site URL used for links inside WhatsApp messages.
 *
 * Reading `window.location.origin` during render would cause hydration
 * mismatches, so the public environment variable is used with the production
 * domain as a deterministic fallback on both server and client.
 */
export const PUBLIC_SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://advixio360.com"
).replace(/\/+$/, "");

/**
 * Builds the absolute product page URL for a slug.
 */
export function buildProductUrl(slug: string): string {
  return `${PUBLIC_SITE_URL}/products/${encodeURIComponent(slug)}`;
}
