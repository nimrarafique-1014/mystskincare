import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchCategoryBySlug } from "@/lib/api";
import { CategoryCatalogClient } from "@/components/CategoryCatalogClient";

export const revalidate = 60;

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { category } = await fetchCategoryBySlug(slug);
  if (!category) return { title: "Collections" };
  const canonical = `/category/${category.id}`;
  return {
    title: category.name,
    description: category.bl,
    alternates: { canonical },
    openGraph: {
      url: canonical,
      title: `${category.name} · MYST Skin Care`,
      description: category.bl,
      images: [category.image ?? "/images/hero.jpg"],
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const { category, products } = await fetchCategoryBySlug(slug);
  if (!category) {
    redirect("/shop");
  }

  const topPhoto = category.image ?? "/images/cream.jpg";
  const bottomPhoto =
    category.id === "face" ? "/images/body.jpg" : "/images/story.jpg";

  return (
    <>
      <section className="cat-hero">
        <div className="w cat-hero-inner">
          <span className="cat-watermark" aria-hidden="true">
            MYST
          </span>

          <div className="cat-hero-top">
            <div className="cat-hero-title">
              <h1>{category.name}</h1>
              <p>{category.bl}</p>
            </div>

            <div className="cat-hero-img top">
              <img src={topPhoto} alt={`${category.name} skincare collection`} />
            </div>
          </div>

          <div className="cat-hero-bottom">
            <div className="cat-hero-img bot">
              <img src={bottomPhoto} alt="MYST botanical skincare lineup" />
            </div>

            <div className="cat-hero-note">
              <p>
                Thoughtfully formulated essentials combining gentle hydration,
                barrier support, and botanical actives—fewer steps, calmer skin,
                and consistent everyday care.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div id="catalog" className="w" style={{ paddingTop: 28, paddingBottom: 96 }}>
        <CategoryCatalogClient categoryId={category.id} products={products} />
      </div>
    </>
  );
}
