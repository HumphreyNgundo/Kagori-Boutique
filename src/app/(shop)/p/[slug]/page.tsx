import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { ProductGrid } from "@/components/shop/ProductCard";
import { ProductSelectionProvider } from "@/components/shop/ProductSelection";
import { VariantPicker, type PickerVariant } from "@/components/shop/VariantPicker";
import { availableOf, getProduct, relatedProducts } from "@/lib/repo/catalog";
import { galleryOf, photoAxisOf } from "@/lib/options";
import { ksh } from "@/lib/money";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const card = await getProduct((await params).slug);
  return card
    ? { title: card.product.name, description: card.product.summary }
    : { title: "Product" };
}

const PROMISES = [
  { icon: Truck, title: "Delivery countrywide", body: "Same-day in Nairobi CBD, 1–3 days upcountry." },
  { icon: ShieldCheck, title: "Checked before it ships", body: "Every item is inspected and photographed at packing." },
  { icon: RotateCcw, title: "7-day exchange", body: "Wrong size? Swap it, unworn, with the receipt." },
];

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = await getProduct(slug);
  if (!card) notFound();

  const { product, category, variants, optionAxes } = card;
  const related = await relatedProducts(card);
  const pickerVariants: PickerVariant[] = variants.map((v) => ({
    id: v.id,
    options: v.options,
    price: v.price,
    available: availableOf(v),
  }));
  // Photos are grouped by the colour they show, so paging runs colour by
  // colour rather than hopping between them.
  const photoAxis = photoAxisOf(optionAxes);
  const shots = galleryOf(product, photoAxis ? optionAxes[photoAxis] : []);
  const opening = variants.find((v) => availableOf(v) > 0) ?? variants[0];
  const openingOption = photoAxis ? opening?.options[photoAxis] ?? null : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav className="flex items-center gap-1.5 text-xs text-subtle" aria-label="Breadcrumb">
        <Link href="/shop" className="transition hover:text-brand">Shop</Link>
        <ChevronRight size={12} />
        <Link href={`/c/${category.slug}`} className="transition hover:text-brand">{category.name}</Link>
        <ChevronRight size={12} />
        <span className="truncate text-muted">{product.name}</span>
      </nav>

      <ProductSelectionProvider initialOption={openingOption}>
        <div className="mt-6 grid gap-10 lg:grid-cols-2">
          <ProductGallery
            shots={shots}
            productName={product.name}
            slug={product.slug}
            family={category.family}
            axisName={photoAxis}
          />

          <div>
            <p className="eyebrow">{category.name}</p>
            <h1 className="mt-2 text-balance text-3xl font-extrabold tracking-tight sm:text-4xl">{product.name}</h1>
            <p className="mt-3 text-base leading-relaxed text-muted">{product.summary}</p>

            {product.compareAtPrice && product.compareAtPrice > card.fromPrice && (
              <p className="mt-3 text-sm">
                <span className="text-subtle line-through">{ksh(product.compareAtPrice)}</span>{" "}
                <span className="badge bg-[var(--danger-soft)] text-[var(--danger)]">
                  Save {ksh(product.compareAtPrice - card.fromPrice)}
                </span>
              </p>
            )}

            <div className="mt-8">
              <VariantPicker variants={pickerVariants} axes={optionAxes} />
            </div>

            <div className="mt-8 space-y-4 border-t border-line pt-8">
              <h2 className="text-sm font-semibold">About this piece</h2>
              <p className="text-sm leading-relaxed text-muted">{product.description}</p>
              {product.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {product.tags.map((tag) => (
                    <span key={tag} className="badge bg-surface-2 text-muted">{tag}</span>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {PROMISES.map((p) => (
                <div key={p.title} className="card p-4">
                  <p.icon size={16} className="text-brand" />
                  <p className="mt-2.5 text-xs font-semibold">{p.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-subtle">{p.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ProductSelectionProvider>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="text-xl font-bold tracking-tight">More from {category.name}</h2>
          <div className="mt-6">
            <ProductGrid cards={related} />
          </div>
        </section>
      )}
    </div>
  );
}
