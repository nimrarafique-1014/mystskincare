"use client";

import type { Product } from "@/types";
import { useCart } from "@/context/CartContext";
import { ProductCard } from "@/components/ProductCard";
import { MobileSlider } from "@/components/MobileSlider";

export function EssentialsSection({ products }: { products?: Product[] }) {
  const { featuredProducts } = useCart();
  const list = products && products.length ? products : featuredProducts;

  return (
    <section className="s" style={{ paddingTop: 0 }}>
      <div className="w">
        <div className="hd">
          <span className="eb">Best Sellers</span>
          <h2>Meet Our Bestsellers</h2>
          <p>Three steps, one calm routine.</p>
        </div>

        <MobileSlider className="g g3" label="Bestsellers">
          {list.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </MobileSlider>
      </div>
    </section>
  );
}
