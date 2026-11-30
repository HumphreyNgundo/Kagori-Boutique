"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProductArt } from "@/components/ProductArt";
import { useProductSelection } from "@/components/shop/ProductSelection";
import type { GalleryShot } from "@/lib/options";
import type { ProductFamily } from "@/lib/types";

/**
 * The product's photos, one at a time, with a count so it is obvious there
 * are more. Photos are filed under the colour they show, so picking a colour
 * jumps here, and paging through the photos moves the picker in step.
 */
export function ProductGallery({
  shots,
  productName,
  slug,
  family,
  axisName,
}: {
  shots: GalleryShot[];
  productName: string;
  slug: string;
  family: ProductFamily;
  /** "Colour" — what the tag on each photo means, for the caption. */
  axisName: string | null;
}) {
  const selection = useProductSelection();
  const [index, setIndex] = useState(0);
  // Set while we move the picker ourselves, so its answer doesn't bounce back.
  const steering = useRef(false);

  const total = shots.length;
  const current = shots[Math.min(index, Math.max(total - 1, 0))] ?? null;
  const selected = selection?.option ?? null;

  // The shopper picked a colour: show that colour's first photo. We stay put
  // when the photo on screen already suits — either it is that colour, or it
  // is one of the photos that belong to the product as a whole — which is
  // what lets them page through a colour, and through the general shots,
  // without being pulled back.
  useEffect(() => {
    if (!selected || steering.current) return;
    if (current === null || current.option === null || current.option === selected) return;
    const next = shots.findIndex((shot) => shot.option === selected);
    if (next >= 0) setIndex(next);
  }, [selected, shots, current]);

  function go(to: number) {
    if (total === 0) return;
    const next = (to + total) % total;
    setIndex(next);

    // Paging onto another colour's photo selects it, which is the point of
    // scrolling: you see the honey blonde, the picker says honey blonde.
    const option = shots[next]?.option ?? null;
    if (selection && option && option !== selection.option) {
      steering.current = true;
      selection.setOption(option);
      // Cleared after the effect above has seen this render.
      window.setTimeout(() => {
        steering.current = false;
      }, 0);
    }
  }

  if (total === 0) {
    return (
      <div className="card overflow-hidden">
        <ProductArt seed={slug} family={family} className="aspect-square w-full" label={productName} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="card relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current!.url}
          alt={
            current!.option
              ? `${productName} — ${current!.option}`
              : `${productName}, photo ${index + 1} of ${total}`
          }
          fetchPriority={index === 0 ? "high" : "auto"}
          decoding="async"
          className="aspect-square w-full object-cover"
        />

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-bg/85 text-ink shadow-[var(--shadow-md)] backdrop-blur transition hover:bg-bg"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-bg/85 text-ink shadow-[var(--shadow-md)] backdrop-blur transition hover:bg-bg"
            >
              <ChevronRight size={18} />
            </button>

            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-bg/85 px-3 py-1.5 text-xs font-semibold shadow-[var(--shadow-md)] backdrop-blur">
              <span className="tabular-nums">
                {index + 1}/{total}
              </span>
              {current!.option && (
                <span className="text-brand">
                  {axisName ? `${axisName}: ` : ""}
                  {current!.option}
                </span>
              )}
            </div>
          </>
        )}
      </div>

      {total > 1 && (
        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
          {shots.map((shot, i) => (
            <button
              key={shot.url}
              type="button"
              onClick={() => go(i)}
              aria-label={shot.option ? `Show ${shot.option}` : `Show photo ${i + 1}`}
              aria-current={i === index}
              className="card shrink-0 overflow-hidden transition"
              style={{
                width: "5.5rem",
                borderColor: i === index ? "var(--brand)" : undefined,
                boxShadow: i === index ? "0 0 0 2px var(--brand)" : undefined,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={shot.url}
                alt=""
                loading="lazy"
                decoding="async"
                className="aspect-square w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
