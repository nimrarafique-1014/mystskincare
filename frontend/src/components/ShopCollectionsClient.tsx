"use client";

import { useMemo, useState } from "react";
import type { Category } from "@/types";
import { useCart } from "@/context/CartContext";
import { CategoryCard } from "@/components/CategoryCard";
import { MobileSlider } from "@/components/MobileSlider";

export function ShopCollectionsClient({
  categories: propCategories,
}: {
  categories?: Category[];
}) {
  const { categories: ctxCategories } = useCart();
  const categories =
    propCategories && propCategories.length ? propCategories : ctxCategories;
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.bl.toLowerCase().includes(q)
    );
  }, [categories, query]);

  return (
    <>
      <section className="shop-diag">
        <div className="shop-diag-inner">
          <div className="shop-diag-left">
            <div className="shop-diag-copy">
              <h1>
                Natural &amp; Botanical
                <br />
                Skin Care
              </h1>
              <p>
                Thoughtfully formulated essentials for calm, luminous skin in
                just a few mindful daily steps.
              </p>

              <form
                className="shop-search"
                onSubmit={(e) => e.preventDefault()}
                role="search"
              >
                <input
                  id="shop-search-input"
                  type="search"
                  placeholder="Search collection"
                  aria-label="Search collections"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <button type="submit" aria-label="Search">
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle
                      cx="11"
                      cy="11"
                      r="6.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M16 16L20.5 20.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </form>
            </div>
          </div>

          <div className="shop-diag-right">
            <img
              src="/images/cream.jpg"
              alt="MYST Skin Care botanical collection"
            />
            <svg
              className="shop-diag-frame shop-diag-frame-desk"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <polygon
                points="12.2,3 98.6,3 98.6,97 1.8,97"
                fill="none"
                stroke="rgba(255,255,255,0.78)"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <svg
              className="shop-diag-frame shop-diag-frame-mob"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <polygon
                points="25.6,3 97.6,3 97.6,97 2.4,97"
                fill="none"
                stroke="rgba(255,255,255,0.82)"
                strokeWidth="1.4"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
        </div>
      </section>

      <div className="w shop-cats-wrap">
        {filtered.length ? (
          <MobileSlider className="g g3 shop-cat-grid" label="Categories">
            {filtered.map((c) => (
              <CategoryCard key={c.id} category={c} />
            ))}
          </MobileSlider>
        ) : (
          <div className="emp">
            <h3>No collections found</h3>
            <p>Try searching for Face, Body, Hair, Sun, Eyes, or Lips.</p>
          </div>
        )}
      </div>
    </>
  );
}
