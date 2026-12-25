export type PaymentMethod = "cod" | "online";

export type ProductMood = "cleanse" | "treat" | "moisturize";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "REJECTED"
  | "CANCELLED";

export interface Category {
  id: string;
  name: string;
  bl: string;
  image?: string;
  sortOrder?: number;
  isActive?: boolean;
  productCount?: number;
}

export interface Product {
  id: string;
  name: string;
  cat: string;
  type: string;
  step: string;
  mood?: ProductMood;
  featured?: boolean;
  inStock?: boolean;
  stockCount?: number;
  price: number;
  was?: number;
  size: string;
  image?: string;
  cutoutImage?: string;
  gallery?: string[];
  desc: string;
  ing: string;
  how: string;
  sortOrder?: number;
}

export interface CartItem {
  id: string;
  q: number;
}

export interface CheckoutFormData {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zip?: string;
  notes?: string;
  pay: PaymentMethod;
  receiptUrl?: string;
  senderBank?: string;
  senderTitle?: string;
  senderAccount?: string;
  transactionId?: string;
}

export interface OrderItemDetail {
  id?: string;
  productId?: string | null;
  name: string;
  size: string;
  unitPrice: number;
  q: number;
  lineTotal: number;
}

export interface OrderConfirmation {
  id: string;
  orderNumber?: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  zip?: string;
  notes?: string;
  pay: PaymentMethod;
  isPaid?: boolean;
  receiptUrl?: string;
  hasReceipt?: boolean;
  senderBank?: string;
  senderTitle?: string;
  senderAccount?: string;
  transactionId?: string;
  status?: OrderStatus;
  subtotal?: number;
  shipping?: number;
  total: number;
  emailSent?: boolean;
  createdAt?: string;
  items?: OrderItemDetail[];
}

export interface OrderFilterSummary {
  totalOrders: number;
  totalAmount: number;
  subtotalAmount: number;
  shippingAmount: number;
  paidCount: number;
  unpaidCount: number;
  codCount: number;
  onlineCount: number;
}

export interface PaymentAccount {
  id: string;
  label: string;
  provider: string;
  title: string;
  account?: string;
  iban?: string;
}

export interface StoreConfig {
  storeName: string;
  currency: string;
  freeShippingThreshold: number;
  shippingFee: number;
  announcementText: string;
  paymentAccounts?: PaymentAccount[];
}

export interface StoreSettingsData {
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

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  lastLoginAt?: string | null;
}

export interface AdminDashboardData {
  stats: {
    totalProducts: number;
    inStockCount: number;
    outOfStockCount: number;
    featuredCount: number;
    totalCategories: number;
    totalOrders: number;
    pendingOrders: number;
    totalRevenue: number;
    totalSubscribers: number;
  };
  recentOrders: OrderConfirmation[];
  outOfStockProducts: Product[];
  storeConfig: StoreConfig;
  storeSettings?: StoreSettingsData;
  smtpEnabled: boolean;
  cloudinaryEnabled?: boolean;
  smtpSummary?: {
    enabled: boolean;
    rawEnabled: boolean;
    hostConfigured: boolean;
    userConfigured: boolean;
    passConfigured: boolean;
    fromConfigured: boolean;
    adminNotifyConfigured: boolean;
    host: string;
    port: number;
  };
}

export interface SubscriberItem {
  id: string;
  email: string;
  source: string;
  createdAt: string;
}
