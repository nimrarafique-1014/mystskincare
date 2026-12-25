import type {
  Category,
  Order,
  OrderItem,
  Product,
  StoreSettings,
} from "@prisma/client";
import { getPaymentAccounts, type PaymentAccountConfig } from "./config.js";
import { prisma } from "./prisma.js";

export interface StoreConfigDto {
  storeName: string;
  currency: string;
  freeShippingThreshold: number;
  shippingFee: number;
  announcementText: string;
  paymentAccounts: PaymentAccountConfig[];
}

export interface StoreSettingsDto {
  storeName: string;
  currency: string;
  freeShippingThreshold: number;
  shippingFee: number;
  announcementText: string;
  bankName: string;
  bankTitle: string;
  bankIban: string;
  easypaisaTitle: string;
  easypaisaNumber: string;
}

function buildPaymentAccountsFromSettings(
  row: StoreSettings | null
): PaymentAccountConfig[] {
  if (!row) return getPaymentAccounts();
  const accounts: PaymentAccountConfig[] = [];

  const bankName = row.bankName.trim();
  const bankTitle = row.bankTitle.trim();
  const bankIban = row.bankIban.trim();
  if (bankName && bankTitle && bankIban) {
    accounts.push({
      id: "bank",
      label: `Bank Transfer (${bankName})`,
      provider: bankName,
      title: bankTitle,
      iban: bankIban,
    });
  }

  const epTitle = row.easypaisaTitle.trim();
  const epNumber = row.easypaisaNumber.trim();
  if (epTitle && epNumber) {
    accounts.push({
      id: "easypaisa",
      label: "Easypaisa",
      provider: "Easypaisa",
      title: epTitle,
      account: epNumber,
    });
  }

  return accounts;
}

export function getStoreConfig(row?: StoreSettings | null): StoreConfigDto {
  if (row) {
    return {
      storeName: row.storeName,
      currency: row.currency,
      freeShippingThreshold: row.freeShippingThreshold,
      shippingFee: row.shippingFee,
      announcementText: row.announcementText,
      paymentAccounts: buildPaymentAccountsFromSettings(row),
    };
  }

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

export function serializeStoreSettings(row: StoreSettings | null): StoreSettingsDto {
  if (row) {
    return {
      storeName: row.storeName,
      currency: row.currency,
      freeShippingThreshold: row.freeShippingThreshold,
      shippingFee: row.shippingFee,
      announcementText: row.announcementText,
      bankName: row.bankName,
      bankTitle: row.bankTitle,
      bankIban: row.bankIban,
      easypaisaTitle: row.easypaisaTitle,
      easypaisaNumber: row.easypaisaNumber,
    };
  }

  return {
    storeName: process.env.STORE_NAME ?? "MYST Skin Care",
    currency: process.env.CURRENCY_SYMBOL ?? "PKR ",
    freeShippingThreshold: Number(process.env.FREE_SHIPPING_THRESHOLD ?? "3500"),
    shippingFee: Number(process.env.SHIPPING_FEE ?? "250"),
    announcementText:
      process.env.ANNOUNCEMENT_TEXT ??
      "Free shipping on orders over PKR 3,500 · Natural care for everyday skin",
    bankName: process.env.BANK_NAME ?? "",
    bankTitle: process.env.BANK_TITLE ?? "",
    bankIban: process.env.BANK_IBAN ?? "",
    easypaisaTitle: process.env.EASYPAISA_TITLE ?? "",
    easypaisaNumber: process.env.EASYPAISA_NUMBER ?? "",
  };
}

export async function getLiveStoreSettings(): Promise<{
  storeConfig: StoreConfigDto;
  storeSettings: StoreSettingsDto;
}> {
  const row = await prisma.storeSettings.findUnique({
    where: { id: "default" },
  });
  return {
    storeConfig: getStoreConfig(row),
    storeSettings: serializeStoreSettings(row),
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

const PAID_ONLINE_STATUSES = new Set([
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
]);

export function isOrderPaid(paymentMethod: string, status: string): boolean {
  const pay = String(paymentMethod ?? "").toLowerCase();
  const st = String(status ?? "").toUpperCase();
  if (pay === "online") return PAID_ONLINE_STATUSES.has(st);
  if (pay === "cod") return st === "DELIVERED";
  return false;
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
    isPaid: isOrderPaid(o.paymentMethod, o.status),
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
