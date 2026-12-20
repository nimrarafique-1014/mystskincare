"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "@/types";
import { formatMoney } from "@/lib/format";
import { ProductCard } from "@/components/ProductCard";

interface CategoryCatalogClientProps {
  categoryId: string;
  products: Product[];
}

type SortOption = "n" | "l" | "h" | "a";
type PriceFilter = "all" | "u" | "m" | "o";
type StepFilter = "all" | "Cleanse" | "Treat" | "Moisturize";
type MobileFilterMenu = "sort" | "price" | "step" | null;

export function CategoryCatalogClient({
  categoryId,
  products,
}: CategoryCatalogClientProps) {
  const [sort, setSort] = useState<SortOption>("n");
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("all");
  const [stepFilter, setStepFilter] = useState<StepFilter>("all");
  const [openMenu, setOpenMenu] = useState<MobileFilterMenu>(null);
  const mobileBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (
        mobileBarRef.current &&
        !mobileBarRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const filtered = useMemo(() => {
    let list = [...products];
    if (priceFilter === "u") list = list.filter((p) => p.price < 1800);
    if (priceFilter === "m")
      list = list.filter((p) => p.price >= 1800 && p.price <= 2000);
    if (priceFilter === "o") list = list.filter((p) => p.price > 2000);

    if (stepFilter !== "all") {
      list = list.filter((p) =>
        p.step.toLowerCase().includes(stepFilter.toLowerCase())
      );
    }

    if (sort === "l") list.sort((a, b) => a.price - b.price);
    if (sort === "h") list.sort((a, b) => b.price - a.price);
    if (sort === "a") list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [products, priceFilter, stepFilter, sort]);

  const hasFilters = priceFilter !== "all" || stepFilter !== "all" || sort !== "n";

  function resetAll() {
    setPriceFilter("all");
    setStepFilter("all");
    setSort("n");
    setOpenMenu(null);
  }

  const priceOptions: [PriceFilter, string][] = [
    ["all", "All prices"],
    ["u", `Under ${formatMoney(1800)}`],
    ["m", `${formatMoney(1800)} – ${formatMoney(2000)}`],
    ["o", `Over ${formatMoney(2000)}`],
  ];

  const stepOptions: [StepFilter, string][] = [
    ["all", "All steps"],
    ["Cleanse", "01 · Cleanse"],
    ["Treat", "02 · Treat"],
    ["Moisturize", "03 · Moisturize"],
  ];

  const sortOptions: [SortOption, string][] = [
    ["n", "Featured"],
    ["l", "Price: Low to High"],
    ["h", "Price: High to Low"],
    ["a", "Name: A to Z"],
  ];

  const toggleMenu = (menu: Exclude<MobileFilterMenu, null>) => {
    setOpenMenu((prev) => (prev === menu ? null : menu));
  };

  return (
    <div className="cat-layout">
      <aside className="cat-sidebar" aria-label="Product filters">
        <div className="cs-head">
          <h3>Filters</h3>
          {hasFilters ? (
            <button type="button" className="cs-reset" onClick={resetAll}>
              Clear all
            </button>
          ) : null}
        </div>

        <div className="cs-group">
          <h4>Sort by</h4>
          <div className="cs-opts">
            {sortOptions.map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={sort === val ? "on" : undefined}
                onClick={() => setSort(val)}
              >
                <span className="cs-dot" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="cs-group">
          <h4>Price range</h4>
          <div className="cs-opts">
            {priceOptions.map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={priceFilter === val ? "on" : undefined}
                onClick={() => setPriceFilter(val)}
              >
                <span className="cs-dot" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="cs-group cs-last">
          <h4>Routine step</h4>
          <div className="cs-opts">
            {stepOptions.map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={stepFilter === val ? "on" : undefined}
                onClick={() => setStepFilter(val)}
              >
                <span className="cs-dot" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>

      <div className="mob-filters" ref={mobileBarRef}>
        <div className="mob-fbar">
          <button
            type="button"
            className={`mob-fbtn${openMenu === "sort" ? " open" : ""}${sort !== "n" ? " active" : ""}`}
            onClick={() => toggleMenu("sort")}
            aria-expanded={openMenu === "sort"}
          >
            <span>Sort By</span>
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path
                d="M2.5 4.5L6 8l3.5-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <button
            type="button"
            className={`mob-fbtn${openMenu === "price" ? " open" : ""}${priceFilter !== "all" ? " active" : ""}`}
            onClick={() => toggleMenu("price")}
            aria-expanded={openMenu === "price"}
          >
            <span>Price</span>
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path
                d="M2.5 4.5L6 8l3.5-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <button
            type="button"
            className={`mob-fbtn${openMenu === "step" ? " open" : ""}${stepFilter !== "all" ? " active" : ""}`}
            onClick={() => toggleMenu("step")}
            aria-expanded={openMenu === "step"}
          >
            <span>Routine Step</span>
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path
                d="M2.5 4.5L6 8l3.5-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {openMenu ? (
          <div className="mob-fpop" role="listbox" aria-label={`${openMenu} options`}>
            <div className="mob-fpop-head">
              <span>
                {openMenu === "sort"
                  ? "Sort Products"
                  : openMenu === "price"
                    ? "Price Range"
                    : "Routine Step"}
              </span>
              {hasFilters ? (
                <button type="button" className="cs-reset" onClick={resetAll}>
                  Clear all
                </button>
              ) : null}
            </div>

            {openMenu === "sort"
              ? sortOptions.map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    role="option"
                    aria-selected={sort === val}
                    className={sort === val ? "mob-fopt on" : "mob-fopt"}
                    onClick={() => {
                      setSort(val);
                      setOpenMenu(null);
                    }}
                  >
                    <span>{label}</span>
                    <i aria-hidden="true" />
                  </button>
                ))
              : null}

            {openMenu === "price"
              ? priceOptions.map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    role="option"
                    aria-selected={priceFilter === val}
                    className={priceFilter === val ? "mob-fopt on" : "mob-fopt"}
                    onClick={() => {
                      setPriceFilter(val);
                      setOpenMenu(null);
                    }}
                  >
                    <span>{label}</span>
                    <i aria-hidden="true" />
                  </button>
                ))
              : null}

            {openMenu === "step"
              ? stepOptions.map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    role="option"
                    aria-selected={stepFilter === val}
                    className={stepFilter === val ? "mob-fopt on" : "mob-fopt"}
                    onClick={() => {
                      setStepFilter(val);
                      setOpenMenu(null);
                    }}
                  >
                    <span>{label}</span>
                    <i aria-hidden="true" />
                  </button>
                ))
              : null}
          </div>
        ) : null}
      </div>

      <div>
        <div className="cat-top">
          <span className="ct" id="ct">
            Showing {filtered.length} of {products.length} product
            {products.length === 1 ? "" : "s"}
          </span>
          {hasFilters ? (
            <button
              type="button"
              className="cs-reset mob-top-reset"
              onClick={resetAll}
            >
              Reset filters
            </button>
          ) : null}
        </div>

        <div className="g g4" id="gr" data-c={categoryId}>
          {filtered.length ? (
            filtered.map((p) => <ProductCard key={p.id} product={p} />)
          ) : (
            <div className="emp" style={{ gridColumn: "1/-1" }}>
              <h3>{products.length ? "No matches" : "Coming soon"}</h3>
              <p>
                {products.length
                  ? "Try clearing or changing your selected filters."
                  : "New products will be added here as they launch."}
              </p>
              {products.length ? (
                <button
                  type="button"
                  className="btn o s"
                  style={{ marginTop: 18 }}
                  onClick={resetAll}
                >
                  Reset Filters
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
