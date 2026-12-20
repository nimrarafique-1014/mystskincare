import Link from "next/link";
import type { Category } from "@/types";
import { getProductCountByCategory } from "@/data/catalog";
import { ProductImage } from "@/components/ProductImage";

interface CategoryCardProps {
  category: Category;
}

export function CategoryCard({ category }: CategoryCardProps) {
  const count = getProductCountByCategory(category.id);

  return (
    <Link className="cc" href={`/category/${category.id}`}>
      <ProductImage image={category.image} alt={category.name} />
      {count ? null : <span className="soon">Coming soon</span>}
      <div className="lb">
        <h3>{category.name}</h3>
      </div>
    </Link>
  );
}
