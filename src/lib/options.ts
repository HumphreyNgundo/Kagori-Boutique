import type { Product } from "@/lib/types";

/**
 * Photos are tagged with the option value they show. In practice that is
 * nearly always the colour — one unit photographed in black and in honey
 * blonde — so these are the axis names we treat as "the one with a look".
 */
const PHOTOGRAPHED_AXES = ["colour", "color", "shade", "texture"];

/** The axis whose values a photo can belong to, or null if there isn't one. */
export function photoAxisOf(axes: Record<string, string[]>): string | null {
  const names = Object.keys(axes);
  return (
    names.find((name) => PHOTOGRAPHED_AXES.includes(name.trim().toLowerCase())) ??
    null
  );
}

/** Every value of the photographed axis, in the order the picker shows them. */
export function photoAxisValues(axes: Record<string, string[]>): string[] {
  const axis = photoAxisOf(axes);
  return axis ? axes[axis] : [];
}

export interface GalleryShot {
  url: string;
  /** The option value this photo shows, or null when it shows the product. */
  option: string | null;
}

/**
 * The gallery in display order: the photos for each option value stay
 * together, so scrolling moves from one colour to the next rather than
 * hopping about, and untagged photos lead.
 */
export function galleryOf(
  product: Pick<Product, "images" | "imageOptions">,
  order: string[] = [],
): GalleryShot[] {
  const tags = product.imageOptions ?? {};
  const shots = product.images.map((url) => ({ url, option: tags[url] ?? null }));
  const rank = (option: string | null) => {
    if (option === null) return -1;
    const index = order.indexOf(option);
    return index === -1 ? order.length : index;
  };
  return shots
    .map((shot, index) => ({ shot, index }))
    .sort((a, b) => rank(a.shot.option) - rank(b.shot.option) || a.index - b.index)
    .map(({ shot }) => shot);
}
