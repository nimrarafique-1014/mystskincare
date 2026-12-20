import type { Metadata } from "next";
import { fetchCatalog } from "@/lib/api";
import { ShopCollectionsClient } from "@/components/ShopCollectionsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Collections",
  description: "Choose a category to explore MYST Skin Care essentials.",
};

export default async function ShopPage() {
  const { categories } = await fetchCatalog();
  return <ShopCollectionsClient categories={categories} />;
}
