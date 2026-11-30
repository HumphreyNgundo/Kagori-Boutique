"use client";

import { useRef, useState, useTransition } from "react";
import { upload } from "@vercel/blob/client";
import { AlertCircle, Check, ImagePlus, Loader2, Star, Trash2, UploadCloud } from "lucide-react";
import {
  attachImagesAction,
  removeImageAction,
  setHeroImageAction,
  setImageOptionAction,
} from "@/lib/actions/admin";

const ALL_COLOURS = "__all__";

interface Chosen {
  file: File;
  status: "waiting" | "uploading" | "done" | "failed";
  error?: string;
}

/**
 * The shop owner's own image pipeline.
 *
 * Each file goes from this browser straight to the blob store, then the URLs
 * are posted back in one small request. Nothing large passes through a Server
 * Action, which is what used to cap this at a single small photo.
 */
export function MediaManager({
  productId,
  slug,
  images,
  imageOptions,
  colourAxis,
  colourValues,
  storageReady,
}: {
  productId: string;
  slug: string;
  images: string[];
  imageOptions: Record<string, string>;
  /** The axis the photos belong to — "Colour" on most products. */
  colourAxis: string | null;
  colourValues: string[];
  storageReady: boolean;
}) {
  const [chosen, setChosen] = useState<Chosen[]>([]);
  const [colour, setColour] = useState<string>(ALL_COLOURS);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ error: string | null; ok: string | null }>({
    error: null,
    ok: null,
  });
  const [, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function reset() {
    setChosen([]);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function uploadAll() {
    setBusy(true);
    setFeedback({ error: null, ok: null });

    const queue = [...chosen];
    const urls: string[] = [];
    let failure: string | null = null;

    for (let i = 0; i < queue.length; i++) {
      if (queue[i].status === "done") continue;
      setChosen((prev) => prev.map((c, n) => (n === i ? { ...c, status: "uploading" } : c)));
      try {
        const blob = await upload(`products/${slug}/${queue[i].file.name}`, queue[i].file, {
          access: "public",
          handleUploadUrl: "/api/upload",
          contentType: queue[i].file.type,
        });
        urls.push(blob.url);
        setChosen((prev) => prev.map((c, n) => (n === i ? { ...c, status: "done" } : c)));
      } catch (error) {
        const message = (error as Error).message || "Upload failed.";
        failure = message;
        setChosen((prev) =>
          prev.map((c, n) => (n === i ? { ...c, status: "failed", error: message } : c)),
        );
      }
    }

    if (!urls.length) {
      setBusy(false);
      setFeedback({ error: failure ?? "Nothing was uploaded.", ok: null });
      return;
    }

    const form = new FormData();
    form.set("productId", productId);
    if (colour !== ALL_COLOURS) form.set("option", colour);
    for (const url of urls) form.append("urls", url);

    const result = await attachImagesAction({ error: null, ok: null }, form);
    setBusy(false);

    if (result.error) {
      setFeedback({ error: result.error, ok: null });
      return;
    }
    setFeedback({
      error: failure ? `${failure} The rest went up.` : null,
      ok: result.ok,
    });
    if (!failure) reset();
    startTransition(() => {});
  }

  const pending = chosen.filter((c) => c.status !== "done").length;

  return (
    <div className="space-y-4">
      {!storageReady && (
        <p className="flex items-start gap-2 rounded-xl bg-[var(--warning-soft)] p-3 text-xs text-[var(--warning)]">
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          Image storage isn&apos;t connected yet. Add a Vercel Blob store to this project and uploads start working
          immediately — no code change.
        </p>
      )}

      {(feedback.error || feedback.ok) && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-xl p-2.5 text-xs font-medium"
          style={{
            background: feedback.error ? "var(--danger-soft)" : "var(--positive-soft)",
            color: feedback.error ? "var(--danger)" : "var(--positive)",
          }}
        >
          {feedback.error ? <AlertCircle size={13} /> : <Check size={13} />}
          {feedback.error ?? feedback.ok}
        </p>
      )}

      <div className="space-y-3">
        <label
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line-strong p-6 text-center transition hover:border-brand"
          htmlFor={`upload-${productId}`}
        >
          <ImagePlus size={22} className="text-brand" />
          <span className="text-sm font-semibold">Choose product photos</span>
          <span className="text-xs text-subtle">
            JPG, PNG, WebP or AVIF · up to 10MB each · pick as many as you like
          </span>
          {chosen.length > 0 && (
            <span className="badge bg-[var(--brand-soft)] text-brand">{chosen.length} selected</span>
          )}
          <input
            id={`upload-${productId}`}
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            className="sr-only"
            disabled={busy}
            onChange={(e) =>
              setChosen(
                Array.from(e.target.files ?? []).map((file) => ({ file, status: "waiting" as const })),
              )
            }
          />
        </label>

        {colourAxis && colourValues.length > 0 && (
          <div>
            <label className="label" htmlFor={`colour-${productId}`}>
              These photos show
            </label>
            <select
              id={`colour-${productId}`}
              value={colour}
              onChange={(e) => setColour(e.target.value)}
              disabled={busy}
              className="input"
            >
              <option value={ALL_COLOURS}>Every {colourAxis.toLowerCase()} — show on all</option>
              {colourValues.map((value) => (
                <option key={value} value={value}>
                  {colourAxis}: {value}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-subtle">
              Shoppers who pick that {colourAxis.toLowerCase()} see these photos first.
            </p>
          </div>
        )}

        {chosen.length > 0 && (
          <ul className="space-y-1 text-xs">
            {chosen.map((c, i) => (
              <li key={`${c.file.name}-${i}`} className="flex items-center gap-2 truncate text-subtle">
                {c.status === "uploading" && <Loader2 size={12} className="shrink-0 animate-spin text-brand" />}
                {c.status === "done" && <Check size={12} className="shrink-0" style={{ color: "var(--positive)" }} />}
                {c.status === "failed" && (
                  <AlertCircle size={12} className="shrink-0" style={{ color: "var(--danger)" }} />
                )}
                <span className="truncate">{c.file.name}</span>
                <span className="shrink-0 tabular-nums">{(c.file.size / 1024 / 1024).toFixed(1)}MB</span>
                {c.error && <span className="truncate" style={{ color: "var(--danger)" }}>{c.error}</span>}
              </li>
            ))}
          </ul>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!storageReady || busy || pending === 0}
            onClick={uploadAll}
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <UploadCloud size={14} />}
            {busy ? "Uploading…" : `Upload${pending > 1 ? ` ${pending} photos` : ""}`}
          </button>
          {chosen.length > 0 && !busy && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
              Clear
            </button>
          )}
        </div>
      </div>

      {images.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((url, i) => (
            <div key={url} className="card overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`Product image ${i + 1}`} className="aspect-square w-full object-cover" />
              <div className="space-y-2 p-2">
                <div className="flex items-center justify-between gap-1">
                  {i === 0 ? (
                    <span className="badge bg-[var(--brand-soft)] text-brand">
                      <Star size={11} /> Hero
                    </span>
                  ) : (
                    <form action={setHeroImageAction}>
                      <input type="hidden" name="productId" value={productId} />
                      <input type="hidden" name="url" value={url} />
                      <button type="submit" className="btn btn-ghost btn-sm !px-2 text-xs">
                        <Star size={12} /> Make hero
                      </button>
                    </form>
                  )}
                  <form action={removeImageAction}>
                    <input type="hidden" name="productId" value={productId} />
                    <input type="hidden" name="url" value={url} />
                    <button type="submit" className="btn btn-ghost btn-sm !px-2" aria-label="Remove image">
                      <Trash2 size={13} />
                    </button>
                  </form>
                </div>

                {colourAxis && colourValues.length > 0 && (
                  <form action={setImageOptionAction}>
                    <input type="hidden" name="productId" value={productId} />
                    <input type="hidden" name="url" value={url} />
                    <label className="sr-only" htmlFor={`tag-${i}`}>
                      Which {colourAxis.toLowerCase()} this photo shows
                    </label>
                    <select
                      id={`tag-${i}`}
                      name="option"
                      defaultValue={imageOptions[url] ?? ""}
                      onChange={(e) => e.currentTarget.form?.requestSubmit()}
                      className="input !py-1.5 text-xs"
                    >
                      <option value="">Shows on all</option>
                      {colourValues.map((value) => (
                        <option key={value} value={value}>{value}</option>
                      ))}
                    </select>
                  </form>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-xl bg-surface-2 p-3 text-xs text-muted">
          No photos yet — the storefront is showing generated artwork for this product. Upload one and it replaces
          the placeholder everywhere.
        </p>
      )}
    </div>
  );
}
