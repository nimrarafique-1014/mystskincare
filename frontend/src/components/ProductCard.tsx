"use client";

import Link from "next/link";
import type { Product } from "@/types";
import { useCart } from "@/context/CartContext";
import { formatMoney } from "@/lib/format";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const isAvailable = product.inStock !== false;

  return (
    <div className="pc pc-v2">
      <Link href={`/product/${product.id}`} className="pc-halo">
        <svg
          className="pc-brush"
          viewBox="0 0 220 220"
          fill="none"
          aria-hidden="true"
        >
          <path
            className="pc-brush-fill"
            d="M112 24c46-3 85 32 87 79 2 48-34 89-83 92-51 3-92-33-94-82-2-47 36-86 90-89Z"
            fill="#e6e3dc"
          />
          <path
            className="pc-brush-fill-2"
            d="M107 32c41 2 76 34 75 76-1 43-35 76-78 75-42-1-74-33-73-75 1-42 35-78 76-76Z"
            fill="#dcd8cf"
            opacity="0.72"
          />
          <path
            className="pc-brush-ring"
            d="M111 16c51-2 94 38 95 90 1 51-39 94-91 96-52 2-96-38-97-89"
            stroke="#484a47"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray="195 16 74 14 140 22"
            opacity="0.42"
          />
          <path
            className="pc-brush-ring-2"
            d="M34 62c18-27 49-43 83-41 47 3 85 43 84 91-1 48-39 87-87 88-35 1-67-16-83-45"
            stroke="#b0916d"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="130 18 58 14 170 24"
            opacity="0.72"
          />
        </svg>
        <span className="pc-shadow" aria-hidden="true" />
        <img
          src={product.cutoutImage ?? product.image ?? "/images/monogram.png"}
          alt={product.name}
        />
      </Link>
      <div className="i">
        <span className="pc-meta">
          {product.type} · {product.size}
          {!isAvailable ? " · Out of Stock" : ""}
        </span>
        <h3>
          <Link href={`/product/${product.id}`}>{product.name}</Link>
        </h3>
        <p className="pc-desc">{product.desc}</p>
        <div className="pr">
          {product.was ? <s>{formatMoney(product.was)}</s> : null}
          {formatMoney(product.price)}
        </div>
        <div className="pc-cta">
          <button
            type="button"
            className="btn s"
            disabled={!isAvailable}
            onClick={() => addToCart(product.id)}
          >
            {isAvailable ? "Add to Bag" : "Out of Stock"}
          </button>
          <Link className="btn s o" href={`/product/${product.id}`}>
            Details
          </Link>
        </div>
      </div>
    </div>
  );
}
