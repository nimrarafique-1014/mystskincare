import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "@/styles/myst.css";
import { fetchCatalog } from "@/lib/api";
import { getSiteUrl } from "@/lib/site";
import { CartProvider } from "@/context/CartContext";
import { StorefrontChrome } from "@/components/StorefrontChrome";

export const revalidate = 60;

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "MYST Skin Care",
    template: "%s · MYST",
  },
  description:
    "Thoughtfully formulated essentials that nourish your skin and reveal its natural radiance.",
  icons: {
    icon: "/icon.png",
  },
  openGraph: {
    url: siteUrl,
    title: "MYST Skin Care",
    description:
      "Thoughtfully formulated essentials that nourish your skin and reveal its natural radiance.",
    type: "website",
    siteName: "MYST Skin Care",
    images: [
      {
        url: "/images/hero.jpg",
        width: 1200,
        height: 630,
        alt: "MYST Skin Care botanical essentials",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "MYST Skin Care",
    description:
      "Thoughtfully formulated essentials that nourish your skin and reveal its natural radiance.",
    images: ["/images/hero.jpg"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const catalog = await fetchCatalog();

  return (
    <html lang="en" className={`${cormorant.variable} ${jost.variable}`}>
      <body>
        <CartProvider
          initialCategories={catalog.categories}
          initialProducts={catalog.products}
          initialStoreConfig={catalog.storeConfig}
        >
          <StorefrontChrome>{children}</StorefrontChrome>
        </CartProvider>
      </body>
    </html>
  );
}
