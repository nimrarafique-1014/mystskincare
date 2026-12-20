import type { Metadata } from "next";
import { fetchCatalog } from "@/lib/api";
import { ShopCollectionsClient } from "@/components/ShopCollectionsClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Collections",
  description: "Choose a category to explore MYST Skin Care essentials.",
  alternates: {
    canonical: "/shop",
  },
  openGraph: {
    url: "/shop",
    title: "Collections · MYST Skin Care",
    description: "Choose a category to explore MYST Skin Care essentials.",
  },
};

export default async function ShopPage() {
  const { categories } = await fetchCatalog();
  return <ShopCollectionsClient categories={categories} />;
}
