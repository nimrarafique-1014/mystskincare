"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Product } from "@/types";
import { useCart } from "@/context/CartContext";
import { ProductImage } from "@/components/ProductImage";

export function HeroStack({ products }: { products?: Product[] }) {
  const { featuredProducts } = useCart();
  const slides = (products && products.length ? products : featuredProducts).slice(0, 3);
  const [active, setActive] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const count = slides.length || 1;

  useEffect(() => {
    setActive(0);
  }, [count]);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setActive((prev) => (prev + 1) % count);
    }, 4200);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [count]);

  function handleSelect(index: number) {
    setActive(index);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setActive((prev) => (prev + 1) % count);
    }, 4200);
  }

  return (
    <div className="hs hs-3d" id="hs">
      <div className="hs-row">
        <div className="stk">
          {slides.map((p, i) => {
            const position = (i - active + count) % count;
            return (
              <article key={p.id} className="hcd" data-p={position}>
                <div className="him">
                  <Link href={`/product/${p.id}`} aria-label={p.name}>
                    <ProductImage
                      image={p.image ?? p.cutoutImage}
                      alt={p.name}
                      typeLabel={p.type}
                    />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        <div className="pg" aria-label="Featured product selector">
          {slides.map((p, k) => (
            <i
              key={p.id}
              className={k === active ? "on" : undefined}
              onClick={() => handleSelect(k)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
