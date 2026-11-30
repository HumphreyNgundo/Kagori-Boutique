import "server-only";
import type { Product } from "@/lib/types";

/**
 * Single seam for product imagery.
 *
 *  1. Seeded products carry stock photography by URL (src/lib/seed/photos.ts).
 *  2. Photos the shop uploads from the admin console go straight from the
 *     browser to Vercel Blob — never through a Server Action, which Next caps
 *     at 1MB and Vercel at 4.5MB, far below a phone photo. The browser asks
 *     /api/upload for a one-shot token, uploads, then posts back the URLs.
 *  3. Anything with no image renders generated studio art.
 *
 * Moving to Cloudinary / S3 / MinIO later means changing the token route and
 * this file, and nothing else.
 */

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
/** A year: an uploaded photo keeps its URL, so it never needs revalidating. */
export const IMAGE_CACHE_SECONDS = 60 * 60 * 24 * 365;

export function heroImage(product: Pick<Product, "images">): string | null {
  return product.images[0] ?? null;
}

export function mediaConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

/** Where a product's photos live in the store, so they are easy to find. */
export function uploadPathFor(slug: string, fileName: string): string {
  const extension = (fileName.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);
  return `products/${slug}/${Date.now()}.${extension || "jpg"}`;
}
