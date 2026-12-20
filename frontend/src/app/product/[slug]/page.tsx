import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchProductBySlug } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { ProductDetailGallery } from "@/components/ProductDetailGallery";
import { ProductDetailActions } from "@/components/ProductDetailActions";
import { RelatedProductsSection } from "@/components/RelatedProductsSection";

import { getSiteUrl } from "@/lib/site";

export const revalidate = 60;

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await fetchProductBySlug(slug);
  if (!product) return { title: "Shop" };
  const canonical = `/product/${product.id}`;
  const ogImg = product.image ?? product.cutoutImage ?? "/images/hero.jpg";
  return {
    title: product.name,
    description: product.desc,
    alternates: { canonical },
    openGraph: {
      url: canonical,
      title: `${product.name} · MYST Skin Care`,
      description: product.desc,
      images: [ogImg],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const { product, category, related, storeConfig } =
    await fetchProductBySlug(slug);
  if (!product) {
    redirect("/shop");
  }

  const savings =
    product.was && product.was > product.price ? product.was - product.price : 0;
  const isAvailable = product.inStock !== false;

  const siteUrl = getSiteUrl();
  const absProductImage = product.image
    ? product.image.startsWith("http")
      ? product.image
      : `${siteUrl}${product.image}`
    : `${siteUrl}/images/hero.jpg`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.desc,
    image: absProductImage,
    url: `${siteUrl}/product/${product.id}`,
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/product/${product.id}`,
      priceCurrency: "PKR",
      price: product.price,
      availability: isAvailable
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="w pd-wrap">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="pd">
        <ProductDetailGallery product={product} />

        <div className="pd-info">
          <div className="pd-kicker">
            <span className="eb">{category?.name ?? product.cat}</span>
          </div>

          <h1>{product.name}</h1>

          <div className="pd-price-row">
            <div className="pr">
              {product.was ? (
                <>
                  <s style={{ color: "var(--mut)" }}>
                    {formatMoney(product.was)}
                  </s>{" "}
                </>
              ) : null}
              {formatMoney(product.price)}
            </div>
            {savings > 0 ? (
              <span className="pd-save">Save {formatMoney(savings)}</span>
            ) : null}
            <span className="pd-stock">
              <i
                aria-hidden="true"
                style={isAvailable ? undefined : { background: "#b94a3c" }}
              />{" "}
              {isAvailable ? "In stock" : "Out of stock"}
            </span>
          </div>

          <p className="ds">{product.desc}</p>

          <ProductDetailActions productId={product.id} inStock={isAvailable} />

          <div className="pd-ship-note">
            Free shipping on orders over{" "}
            {formatMoney(storeConfig.freeShippingThreshold)} · Dispatches in 1–2
            working days
          </div>

          <div className="pd-details">
            <details open>
              <summary>Ingredients</summary>
              <p>{product.ing}</p>
            </details>
            <details>
              <summary>How to use</summary>
              <p>{product.how}</p>
            </details>
            <details>
              <summary>Formulation &amp; shipping</summary>
              <p>
                ISO, HALAL, and GMP certified (Tested &amp; Verified) skincare
                formulation. Orders ship within 1 to 2 working days with free
                delivery over {formatMoney(storeConfig.freeShippingThreshold)}.
              </p>
            </details>
          </div>
        </div>
      </div>

      <RelatedProductsSection products={related} />
    </div>
  );
}
