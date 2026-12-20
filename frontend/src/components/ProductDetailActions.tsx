"use client";

import { useState } from "react";
import { useCart } from "@/context/CartContext";

export function ProductDetailActions({
  productId,
  inStock = true,
}: {
  productId: string;
  inStock?: boolean;
}) {
  const { addToCart } = useCart();
  const [qty, setQty] = useState(1);

  return (
    <div className="by">
      <div className="q">
        <button
          type="button"
          disabled={!inStock}
          onClick={() => setQty((prev) => Math.max(1, prev - 1))}
        >
          −
        </button>
        <span id="qv">{qty}</span>
        <button
          type="button"
          disabled={!inStock}
          onClick={() => setQty((prev) => prev + 1)}
        >
          +
        </button>
      </div>
      <button
        type="button"
        className="btn"
        id="ad"
        disabled={!inStock}
        onClick={() => addToCart(productId, qty)}
      >
        {inStock ? "Add to Bag" : "Out of Stock"}
      </button>
    </div>
  );
}
