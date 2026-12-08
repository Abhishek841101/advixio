export type CloudinaryTransformOptions = {
  width?: number;
  quality?: string | number;
  format?: string;
  crop?: "limit" | "fill" | "fit" | "scale" | "thumb";
};

const CLOUDINARY_UPLOAD_RE =
  /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/i;

export function cloudinaryUrl(
  url: string | undefined | null,
  options: CloudinaryTransformOptions = {}
): string {
  if (!url || typeof url !== "string") return "";
  const value = url.trim();
  if (!value || value.startsWith("data:")) return value;
  const match = value.match(CLOUDINARY_UPLOAD_RE);
  if (!match) return value;

  const [, prefix, rest] = match;
  // Skip if a transformation segment already exists (e.g. f_auto,q_auto,w_480,...).
  const firstSegment = rest.split("/")[0] || "";
  const hasTransform = /(^|,)(w_|h_|c_|f_|q_|ar_|g_|dpr_|e_|t_)/.test(firstSegment);
  if (hasTransform) return value;

  const { width, quality = "auto", format = "auto", crop = "limit" } = options;
  const parts: string[] = [];
  if (format) parts.push(`f_${format}`);
  if (quality) parts.push(`q_${quality}`);
  if (width) parts.push(`w_${Math.round(width)}`);
  if (crop) parts.push(`c_${crop}`);
  if (parts.length === 0) return value;

  return `${prefix}${parts.join(",")}/${rest}`;
}

export function cloudinarySrcSet(
  url: string | undefined | null,
  widths: number[],
  options: Omit<CloudinaryTransformOptions, "width"> = {}
): string {
  if (!url || typeof url !== "string") return "";
  const value = url.trim();
  if (!value || value.startsWith("data:")) return "";
  if (!CLOUDINARY_UPLOAD_RE.test(value)) return "";
  return widths
    .map((width) => `${cloudinaryUrl(value, { ...options, width })} ${width}w`)
    .join(", ");
}
