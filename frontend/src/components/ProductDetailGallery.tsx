"use client";

import { useCallback, useEffect, useState } from "react";
import type { Product } from "@/types";

const IMAGE_CAPTIONS = [
  "Signature View",
  "Studio Bottle",
  "Texture Detail",
  "Daily Ritual",
];

export function ProductDetailGallery({ product }: { product: Product }) {
  const images =
    product.gallery && product.gallery.length
      ? product.gallery
      : [product.image ?? "/images/monogram.png"];

  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  const count = images.length;
  const activeSrc = images[index] ?? images[0];
  const isCutout = activeSrc.toLowerCase().split("?")[0].endsWith(".png");
  const mood = product.mood ?? "cleanse";

  const goPrev = useCallback(() => {
    setZoomed(false);
    setIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    setZoomed(false);
    setIndex((prev) => (prev + 1) % count);
  }, [count]);

  useEffect(() => {
    setIndex(0);
    setZoomed(false);
  }, [product.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goPrev, goNext]);

  return (
    <div className="pd-gal" data-mood={mood}>
      <div className="pd-v2">
        {count > 1 ? (
          <div className="pd-rail" role="list" aria-label="Image previews">
            {images.map((src, i) => {
              const thumbCut = src.toLowerCase().split("?")[0].endsWith(".png");
              return (
                <button
                  key={src}
                  type="button"
                  className={`pd-rth ${i === index ? "on" : ""} ${thumbCut ? "is-cut" : ""}`}
                  onClick={() => {
                    setIndex(i);
                    setZoomed(false);
                  }}
                  aria-label={`Preview ${IMAGE_CAPTIONS[i] ?? i + 1}`}
                >
                  <img src={src} alt="" />
                  <span>0{i + 1}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="pd-stage-col">
          <div className="pd-stage">
            <div
              className={`pd-frame ${isCutout ? "is-cut" : ""} ${zoomed ? "zoom" : ""}`}
              onClick={() => setZoomed((z) => !z)}
              title={zoomed ? "Click to reset zoom" : "Click to inspect"}
            >
              {isCutout ? (
                <svg
                  className="pd-ring"
                  viewBox="0 0 260 260"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="130"
                    cy="130"
                    r="102"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="140 16 70 14"
                    opacity="0.32"
                  />
                  <circle
                    cx="130"
                    cy="130"
                    r="82"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeDasharray="90 18"
                    opacity="0.2"
                  />
                </svg>
              ) : null}

              <img
                key={activeSrc}
                className={isCutout ? "cut" : "full"}
                src={activeSrc}
                alt={`${product.name} — ${IMAGE_CAPTIONS[index] ?? "Preview"}`}
              />

              <button
                type="button"
                className="pd-zoom-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomed((z) => !z);
                }}
                aria-label={zoomed ? "Zoom out" : "Zoom in"}
              >
                {zoomed ? "−" : "+"}
              </button>
            </div>
          </div>

          <div className="pd-bar-btm">
            <div className="pd-cap">
              <b>
                0{index + 1} / 0{count}
              </b>
              <span>{IMAGE_CAPTIONS[index] ?? "Detail"}</span>
            </div>
            {count > 1 ? (
              <div className="pd-nav">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous image"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next image"
                >
                  →
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
