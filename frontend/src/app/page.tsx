import type { Metadata } from "next";
import Link from "next/link";
import { fetchCatalog } from "@/lib/api";
import { getSiteUrl } from "@/lib/site";
import { HeroStack } from "@/components/HeroStack";
import { CategoryCard } from "@/components/CategoryCard";
import { EssentialsSection } from "@/components/EssentialsSection";
import { PhilosophyShowcase } from "@/components/PhilosophyShowcase";

export const revalidate = 60;

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
  openGraph: {
    url: "/",
  },
};

const RITUAL_STEPS = ["Cleanse", "Treat", "Moisturize"];

export default async function HomePage() {
  const { categories, featuredProducts, products } = await fetchCatalog();
  const showcaseProducts = (
    featuredProducts.length ? featuredProducts : products
  ).slice(0, 3);
  const siteUrl = getSiteUrl();

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "MYST Skin Care",
      url: siteUrl,
      logo: `${siteUrl}/images/logo.png`,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "MYST Skin Care",
      url: siteUrl,
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <section className="hb">
        <div className="w hero">
          <div>
            <h1>
              Glow <em>naturally.</em>
              <br />
              Feel beautiful.
            </h1>
            <p>
              Thoughtfully formulated essentials that nourish your skin and
              reveal its natural radiance.
            </p>
            <div className="a">
              <Link className="btn" href="/shop">
                Shop the collection
              </Link>
              <Link className="btn o" href="/about">
                Explore our story
              </Link>
            </div>
            <div className="st">
              <div>
                <b>Natural Care</b>
                <span>Thoughtfully selected botanical ingredients</span>
              </div>
              <div>
                <b>Skin First</b>
                <span>Formulated around everyday skin needs</span>
              </div>
              <div>
                <b>Simple Routine</b>
                <span>Three easy steps for calm, mindful skin</span>
              </div>
            </div>
          </div>

          <HeroStack products={showcaseProducts} />
        </div>
      </section>

      <section className="s" style={{ paddingTop: 30 }}>
        <div className="w">
          <div className="hd">
            <span className="eb">Shop by category</span>
            <h2>Find Your Ritual</h2>
          </div>
          <div className="g g3 shop-cat-grid">
            {categories.slice(0, 3).map((c) => (
              <CategoryCard key={c.id} category={c} />
            ))}
          </div>
          <p style={{ textAlign: "center", marginTop: 42 }}>
            <Link className="btn o" href="/shop">
              View All Categories
            </Link>
          </p>
        </div>
      </section>

      <EssentialsSection products={showcaseProducts} />

      <PhilosophyShowcase />

      <div className="rit">
        {showcaseProducts.map((p, i) => (
          <Link key={p.id} href={`/product/${p.id}`}>
            <b>0{i + 1}</b>
            <h3>{RITUAL_STEPS[i] ?? p.type}</h3>
            <p>{p.name}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
