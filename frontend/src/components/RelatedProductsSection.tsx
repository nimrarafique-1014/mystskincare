import type { Product } from "@/types";
import { ProductCard } from "@/components/ProductCard";

export function RelatedProductsSection({ products }: { products: Product[] }) {
  if (!products.length) return null;

  return (
    <>
      <div className="hd">
        <span className="eb">Complete the ritual</span>
        <h2>You May Also Like</h2>
      </div>
      <div className="g g3" style={{ paddingBottom: 96 }}>
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </>
  );
}
