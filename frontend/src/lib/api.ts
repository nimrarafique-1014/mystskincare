import {
  CATEGORIES,
  FEATURED_PRODUCTS,
  PRODUCTS,
  STORE_CONFIG,
  getCategoryById,
  getProductById,
  getProductsByCategory,
} from "@/data/catalog";
import type {
  AdminDashboardData,
  AdminUser,
  Category,
  OrderConfirmation,
  OrderFilterSummary,
  OrderStatus,
  Product,
  StoreConfig,
  StoreSettingsData,
  SubscriberItem,
} from "@/types";

function getServerBackendUrl(): string {
  return (
    process.env.BACKEND_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://127.0.0.1:4000"
  );
}

export interface CatalogResponse {
  categories: Category[];
  products: Product[];
  featuredProducts: Product[];
  storeConfig: StoreConfig;
}

export async function fetchCatalog(): Promise<CatalogResponse> {
  try {
    const res = await fetch(`${getServerBackendUrl()}/api/catalog`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as CatalogResponse;
  } catch {
    return {
      categories: CATEGORIES,
      products: PRODUCTS,
      featuredProducts: FEATURED_PRODUCTS,
      storeConfig: STORE_CONFIG,
    };
  }
}

export async function fetchCategoryBySlug(slug: string): Promise<{
  category: Category | null;
  products: Product[];
}> {
  try {
    const res = await fetch(
      `${getServerBackendUrl()}/api/categories/${encodeURIComponent(slug)}`,
      { next: { revalidate: 60 } }
    );
    if (res.status === 404) return { category: null, products: [] };
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as { category: Category; products: Product[] };
  } catch {
    const cat = getCategoryById(slug) ?? null;
    return {
      category: cat,
      products: cat ? getProductsByCategory(cat.id) : [],
    };
  }
}

export async function fetchProductBySlug(slug: string): Promise<{
  product: Product | null;
  category: Category | null;
  related: Product[];
  storeConfig: StoreConfig;
}> {
  try {
    const res = await fetch(
      `${getServerBackendUrl()}/api/products/${encodeURIComponent(slug)}`,
      { next: { revalidate: 60 } }
    );
    if (res.status === 404) {
      return {
        product: null,
        category: null,
        related: [],
        storeConfig: STORE_CONFIG,
      };
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as {
      product: Product;
      category: Category | null;
      related: Product[];
      storeConfig: StoreConfig;
    };
  } catch {
    const prod = getProductById(slug) ?? null;
    return {
      product: prod,
      category: prod ? (getCategoryById(prod.cat) ?? null) : null,
      related: prod
        ? PRODUCTS.filter((x) => x.id !== prod.id && x.featured).slice(0, 3)
        : [],
      storeConfig: STORE_CONFIG,
    };
  }
}

async function apiRequest<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(path, {
    credentials: "include",
    ...options,
    headers: {
      ...(options?.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...options?.headers,
    },
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof payload?.error === "string" ? payload.error : `Request failed (${res.status})`
    );
  }
  return payload as T;
}

/* ---------------- STOREFRONT CLIENT CALLS ---------------- */

export function fetchClientCatalog(): Promise<CatalogResponse> {
  return apiRequest<CatalogResponse>("/api/catalog", { cache: "no-store" });
}

export function subscribeNewsletter(email: string): Promise<{
  ok: boolean;
  alreadySubscribed: boolean;
  message: string;
}> {
  return apiRequest("/api/subscribers", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function uploadOrderReceipt(
  file: File
): Promise<{ ok: boolean; url: string; receiptToken: string }> {
  const form = new FormData();
  form.append("receipt", file);
  return apiRequest("/api/orders/receipt", {
    method: "POST",
    body: form,
  });
}

export function submitOrder(data: {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zip?: string;
  notes?: string;
  pay: string;
  receiptUrl?: string;
  receiptToken?: string;
  senderBank?: string;
  senderTitle?: string;
  senderAccount?: string;
  transactionId?: string;
  items: { id: string; q: number }[];
}): Promise<{ order: OrderConfirmation; confirmationToken?: string }> {
  return apiRequest("/api/orders", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function getOrderConfirmation(
  orderNumber: string,
  token?: string
): Promise<{ order: OrderConfirmation }> {
  const qs = token ? `?token=${encodeURIComponent(token)}` : "";
  return apiRequest(`/api/orders/${encodeURIComponent(orderNumber)}${qs}`, {
    cache: "no-store",
  });
}

/* ---------------- AUTH & ADMIN CLIENT CALLS ---------------- */

export function getAdminSession(): Promise<{
  authenticated: boolean;
  admin: AdminUser;
}> {
  return apiRequest("/api/auth/me", { cache: "no-store" });
}

export function loginAdmin(
  email: string,
  password: string
): Promise<{ admin: AdminUser }> {
  return apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function logoutAdmin(): Promise<{ ok: boolean }> {
  return apiRequest("/api/auth/logout", { method: "POST" });
}

export function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; message: string }> {
  return apiRequest("/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export function getAdminDashboard(): Promise<AdminDashboardData> {
  return apiRequest("/api/admin/dashboard", { cache: "no-store" });
}

export function updateAdminStoreSettings(
  data: StoreSettingsData
): Promise<{
  storeSettings: StoreSettingsData;
  storeConfig: StoreConfig;
  message: string;
}> {
  return apiRequest("/api/admin/store-settings", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function testAdminSmtp(): Promise<{ ok: boolean; message: string }> {
  return apiRequest("/api/admin/settings/test-smtp", { method: "POST" });
}

export type EmailPreviewKind =
  | "order-customer"
  | "order-admin"
  | "status-update"
  | "welcome";

export function getAdminEmailPreview(
  kind: EmailPreviewKind,
  status?: string
): Promise<{ subject: string; text: string; html: string }> {
  const params = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest(
    `/api/admin/settings/email-preview/${encodeURIComponent(kind)}${params}`,
    { cache: "no-store" }
  );
}

export function uploadAdminImage(file: File): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest("/api/admin/upload", {
    method: "POST",
    body: formData,
  });
}

export function getAdminProducts(params?: {
  q?: string;
  cat?: string;
  step?: string;
  stock?: string;
  featured?: string;
}): Promise<{ products: Product[] }> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.cat && params.cat !== "all") qs.set("cat", params.cat);
  if (params?.step && params.step !== "all") qs.set("step", params.step);
  if (params?.stock && params.stock !== "all") qs.set("stock", params.stock);
  if (params?.featured && params.featured !== "all")
    qs.set("featured", params.featured);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest(`/api/admin/products${suffix}`, { cache: "no-store" });
}

export function createAdminProduct(
  data: Partial<Product>
): Promise<{ product: Product }> {
  return apiRequest("/api/admin/products", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateAdminProduct(
  id: string,
  data: Partial<Product>
): Promise<{ product: Product }> {
  return apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function patchAdminProductStatus(
  id: string,
  data: { inStock?: boolean; featured?: boolean }
): Promise<{ product: Product }> {
  return apiRequest(`/api/admin/products/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteAdminProduct(id: string): Promise<{ ok: boolean }> {
  return apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function getAdminCategories(): Promise<{ categories: Category[] }> {
  return apiRequest("/api/admin/categories", { cache: "no-store" });
}

export function createAdminCategory(
  data: Partial<Category>
): Promise<{ category: Category }> {
  return apiRequest("/api/admin/categories", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateAdminCategory(
  id: string,
  data: Partial<Category>
): Promise<{ category: Category }> {
  return apiRequest(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function deleteAdminCategory(id: string): Promise<{ ok: boolean }> {
  return apiRequest(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export interface AdminOrderFilterParams {
  status?: string;
  pay?: string;
  paid?: string;
  city?: string;
  from?: string;
  to?: string;
  fromIso?: string;
  toIso?: string;
  q?: string;
}

function buildAdminOrdersQuery(params?: AdminOrderFilterParams): string {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== "ALL") qs.set("status", params.status);
  if (params?.pay && params.pay !== "ALL") qs.set("pay", params.pay);
  if (params?.paid && params.paid !== "ALL") qs.set("paid", params.paid);
  if (params?.city && params.city !== "ALL") qs.set("city", params.city);
  if (params?.from) qs.set("from", params.from);
  if (params?.to) qs.set("to", params.to);
  if (params?.fromIso) qs.set("fromIso", params.fromIso);
  if (params?.toIso) qs.set("toIso", params.toIso);
  if (params?.q) qs.set("q", params.q);
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export function getAdminOrders(params?: AdminOrderFilterParams): Promise<{
  orders: OrderConfirmation[];
  cities: string[];
  summary: OrderFilterSummary;
}> {
  return apiRequest(`/api/admin/orders${buildAdminOrdersQuery(params)}`, {
    cache: "no-store",
  });
}

export async function downloadAdminOrdersExcel(
  params?: AdminOrderFilterParams
): Promise<string> {
  const res = await fetch(
    `/api/admin/orders/export${buildAdminOrdersQuery(params)}`,
    {
      method: "GET",
      credentials: "include",
    }
  );
  if (!res.ok) {
    let message = `Export failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // ignore non-json body
    }
    throw new Error(message);
  }

  const disposition = res.headers.get("Content-Disposition") ?? "";
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] || "MYST-Orders.xlsx";

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return filename;
}

export function updateAdminOrderStatus(
  id: string,
  status: OrderStatus
): Promise<{ order: OrderConfirmation }> {
  return apiRequest(`/api/admin/orders/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function getAdminSubscribers(
  q?: string
): Promise<{ subscribers: SubscriberItem[] }> {
  const suffix = q ? `?q=${encodeURIComponent(q)}` : "";
  return apiRequest(`/api/admin/subscribers${suffix}`, { cache: "no-store" });
}

export function deleteAdminSubscriber(id: string): Promise<{ ok: boolean }> {
  return apiRequest(`/api/admin/subscribers/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
