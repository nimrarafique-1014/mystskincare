"use client";

import { useCart } from "@/context/CartContext";

export function AnnouncementBar() {
  const { storeConfig } = useCart();
  return <div className="ann">{storeConfig.announcementText}</div>;
}
