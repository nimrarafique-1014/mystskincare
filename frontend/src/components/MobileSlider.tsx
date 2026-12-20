"use client";

import React, { useRef } from "react";

interface MobileSliderProps {
  className?: string;
  label: string;
  children: React.ReactNode;
}

export function MobileSlider({ className, label, children }: MobileSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const slide = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(240, el.clientWidth + 16);
    if (dir < 0 && el.scrollLeft <= 6) {
      el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
      return;
    }
    if (dir > 0 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 6) {
      el.scrollTo({ left: 0, behavior: "smooth" });
      return;
    }
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  return (
    <div
      className="ms-wrap"
      aria-roledescription="carousel"
      aria-label={label}
    >
      <button
        type="button"
        className="ms-arrow ms-prev"
        onClick={() => slide(-1)}
        aria-label={`Previous ${label}`}
      >
        ‹
      </button>
      <div
        ref={trackRef}
        className={className ? `ms-track ${className}` : "ms-track"}
      >
        {children}
      </div>
      <button
        type="button"
        className="ms-arrow ms-next"
        onClick={() => slide(1)}
        aria-label={`Next ${label}`}
      >
        ›
      </button>
    </div>
  );
}
