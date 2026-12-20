"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";

export function ShopDrawer() {
  const { drawerOpen, closeDrawer, categories, getProductCountByCategory } =
    useCart();
  const openedAtRef = useRef(0);

  useEffect(() => {
    if (drawerOpen) {
      openedAtRef.current = Date.now();
    }
  }, [drawerOpen]);

  const handleOverlayClick = () => {
    if (Date.now() - openedAtRef.current < 380) return;
    closeDrawer();
  };

  const handleDrawerClickCapture = (e: React.MouseEvent<HTMLElement>) => {
    if (
      Date.now() - openedAtRef.current < 380 &&
      !(e.target as HTMLElement).closest("button.x")
    ) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <>
      <div id="ov" onClick={handleOverlayClick} />
      <aside
        id="dr"
        aria-hidden={!drawerOpen}
        onClickCapture={handleDrawerClickCapture}
      >
        <button
          type="button"
          className="x"
          onClick={closeDrawer}
          aria-label="Close"
        >
          ×
        </button>

        <span className="eb">Shop by category</span>
        <h3>Our Collections</h3>

        <div id="dl">
          {categories.map((c) => {
            const count =
              typeof c.productCount === "number"
                ? c.productCount
                : getProductCountByCategory(c.id);
            return (
              <Link
                key={c.id}
                className="it"
                href={`/category/${c.id}`}
                onClick={closeDrawer}
              >
                <span>{c.name}</span>
                <small>{count || "Soon"}</small>
              </Link>
            );
          })}
        </div>

        <Link
          className="btn o b"
          href="/shop"
          style={{ marginTop: 26 }}
          onClick={closeDrawer}
        >
          View All Categories
        </Link>
      </aside>
    </>
  );
}
