import { STORE_CONFIG } from "@/data/catalog";

export function formatMoney(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  const formatted = Number.isInteger(rounded)
    ? rounded.toLocaleString("en-PK")
    : rounded.toLocaleString("en-PK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
  return `${STORE_CONFIG.currency}${formatted}`;
}
