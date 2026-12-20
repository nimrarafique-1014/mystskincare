"use client";

import { useCart } from "@/context/CartContext";

export function Toast() {
  const { toastMessage, toastVisible } = useCart();

  return (
    <div id="tt" className={toastVisible ? "on" : undefined}>
      {toastMessage}
    </div>
  );
}
