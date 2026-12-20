import type { Category, Order, OrderItem, Product } from "@prisma/client";
import { getPaymentAccounts, type PaymentAccountConfig } from "./config.js";

export interface StoreConfigDto {
  storeName: string;
  currency: string;
  freeShippingThreshold: number;
  shippingFee: number;
  announcementText: string;
  paymentAccounts: PaymentAccountConfig[];
}

export function getStoreConfig(): StoreConfigDto {
  return {
    storeName: process.env.STORE_NAME ?? "MYST Skin Care",
    currency: process.env.CURRENCY_SYMBOL ?? "PKR ",
    freeShippingThreshold: Number(process.env.FREE_SHIPPING_THRESHOLD ?? "3500"),
    shippingFee: Number(process.env.SHIPPING_FEE ?? "250"),
    announcementText:
      process.env.ANNOUNCEMENT_TEXT ??
      "Free shipping on orders over PKR 3,500 · Natural care for everyday skin",
    paymentAccounts: getPaymentAccounts(),
  };
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function parseGallery(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
    }
    return [];
  } catch {
    return [];
  }
}

export function serializeCategory(
  c: Category & { _count?: { products: number } }
) {
  return {
    id: c.id,
    name: c.name,
    bl: c.bl,
    image: c.image ?? undefined,
    sortOrder: c.sortOrder,
    isActive: c.isActive,
    productCount: c._count?.products ?? undefined,
  };
}

export function serializeProduct(p: Product) {
  const gallery = parseGallery(p.galleryJson);
  return {
    id: p.id,
    name: p.name,
    cat: p.cat,
    type: p.type,
    step: p.step,
    mood: p.mood as "cleanse" | "treat" | "moisturize",
    featured: p.featured,
    inStock: p.inStock,
    stockCount: p.stockCount,
    price: p.price,
    was: p.was ?? undefined,
    size: p.size,
    image: p.image ?? undefined,
    cutoutImage: p.cutoutImage ?? undefined,
    gallery: gallery.length
      ? gallery
      : p.image
        ? [p.image]
        : p.cutoutImage
          ? [p.cutoutImage]
          : [],
    desc: p.desc,
    ing: p.ing,
    how: p.how,
    sortOrder: p.sortOrder,
  };
}

export function serializeOrder(o: Order & { items: OrderItem[] }) {
  return {
    id: o.orderNumber,
    dbId: o.id,
    orderNumber: o.orderNumber,
    name: o.customerName,
    email: o.email,
    phone: o.phone,
    address: o.address,
    city: o.city,
    zip: o.zip,
    notes: o.notes,
    pay: o.paymentMethod,
    receiptUrl: o.receiptUrl || undefined,
    senderBank: o.senderBank || undefined,
    senderTitle: o.senderTitle || undefined,
    senderAccount: o.senderAccount || undefined,
    transactionId: o.transactionId || undefined,
    status: o.status,
    subtotal: o.subtotal,
    shipping: o.shipping,
    total: o.total,
    emailSent: o.emailSent,
    createdAt: o.createdAt.toISOString(),
    items: o.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.productName,
      size: item.productSize,
      unitPrice: item.unitPrice,
      q: item.quantity,
      lineTotal: item.lineTotal,
    })),
  };
}
