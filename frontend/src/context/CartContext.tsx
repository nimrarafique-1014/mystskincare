"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import type { CartItem, Category, Product, StoreConfig } from "@/types";
import { CATEGORIES, PRODUCTS, STORE_CONFIG } from "@/data/catalog";
import { fetchClientCatalog } from "@/lib/api";

interface CartContextValue {
  cart: CartItem[];
  totalCount: number;
  subtotal: number;
  hydrated: boolean;
  categories: Category[];
  products: Product[];
  featuredProducts: Product[];
  storeConfig: StoreConfig;
  getProductById: (id: string) => Product | undefined;
  getCategoryById: (id: string) => Category | undefined;
  getProductCountByCategory: (catId: string) => number;
  refreshCatalog: () => Promise<void>;
  addToCart: (id: string, qty?: number) => void;
  updateQuantity: (id: string, delta: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  drawerOpen: boolean;
  toggleDrawer: () => void;
  closeDrawer: () => void;
  mobileMenuOpen: boolean;
  toggleMobileMenu: () => void;
  closeMobileMenu: () => void;
  openShopDrawer: () => void;
  toastMessage: string;
  toastVisible: boolean;
  showToast: (msg: string) => void;
}

const CART_STORAGE_KEY = "myst_cart";
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  children,
  initialCategories = CATEGORIES,
  initialProducts = PRODUCTS,
  initialStoreConfig = STORE_CONFIG,
}: {
  children: React.ReactNode;
  initialCategories?: Category[];
  initialProducts?: Product[];
  initialStoreConfig?: StoreConfig;
}) {
  const pathname = usePathname();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [storeConfig, setStoreConfig] =
    useState<StoreConfig>(initialStoreConfig);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  useEffect(() => {
    setStoreConfig(initialStoreConfig);
  }, [initialStoreConfig]);

  const refreshCatalog = useCallback(async () => {
    try {
      const data = await fetchClientCatalog();
      setCategories(data.categories);
      setProducts(data.products);
      setStoreConfig(data.storeConfig);
      if (Array.isArray(data.products) && data.products.length > 0) {
        const validIds = new Set(data.products.map((p) => p.id));
        setCart((prev) => {
          const next = prev.filter((item) => validIds.has(item.id));
          return next.length === prev.length ? prev : next;
        });
      }
    } catch {
      // Keep current catalog if network refresh fails
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [pathname, refreshCatalog]);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const getProductById = useCallback(
    (id: string) => productMap.get(id),
    [productMap]
  );

  const getCategoryById = useCallback(
    (id: string) => categories.find((c) => c.id === id),
    [categories]
  );

  const getProductCountByCategory = useCallback(
    (catId: string) => products.filter((p) => p.cat === catId).length,
    [products]
  );

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured),
    [products]
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setCart(
            parsed.filter(
              (item) =>
                item &&
                typeof item.id === "string" &&
                typeof item.q === "number" &&
                item.q > 0
            )
          );
        }
      }
    } catch {
      // Ignore storage read errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage write errors
    }
  }, [cart, hydrated]);

  useEffect(() => {
    document.body.classList.toggle("dro", drawerOpen);
  }, [drawerOpen]);

  useEffect(() => {
    setDrawerOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setToastVisible(true);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastVisible(false);
    }, 2200);
  }, []);

  const addToCart = useCallback(
    (id: string, qty = 1) => {
      const product = productMap.get(id);
      if (!product) return;
      if (product.inStock === false) {
        showToast("This product is currently out of stock");
        return;
      }
      setCart((prev) => {
        const existing = prev.find((item) => item.id === id);
        if (existing) {
          return prev.map((item) =>
            item.id === id ? { ...item, q: item.q + qty } : item
          );
        }
        return [...prev, { id, q: qty }];
      });
      showToast("Added to your bag");
    },
    [productMap, showToast]
  );

  const updateQuantity = useCallback((id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, q: item.q + delta } : item
        )
        .filter((item) => item.q >= 1)
    );
  }, []);

  const removeFromCart = useCallback((id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleDrawer = useCallback(() => {
    setMobileMenuOpen(false);
    setDrawerOpen((prev) => !prev);
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const toggleMobileMenu = useCallback(() => {
    setDrawerOpen(false);
    setMobileMenuOpen((prev) => !prev);
  }, []);

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  const openShopDrawer = useCallback(() => {
    setMobileMenuOpen(false);
    setDrawerOpen(true);
  }, []);

  const totalCount = useMemo(
    () =>
      cart.reduce(
        (sum, item) => (productMap.has(item.id) ? sum + item.q : sum),
        0
      ),
    [cart, productMap]
  );

  const subtotal = useMemo(
    () =>
      cart.reduce((sum, item) => {
        const product = productMap.get(item.id);
        return sum + (product ? product.price * item.q : 0);
      }, 0),
    [cart, productMap]
  );

  const value = useMemo(
    () => ({
      cart,
      totalCount,
      subtotal,
      hydrated,
      categories,
      products,
      featuredProducts,
      storeConfig,
      getProductById,
      getCategoryById,
      getProductCountByCategory,
      refreshCatalog,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      drawerOpen,
      toggleDrawer,
      closeDrawer,
      mobileMenuOpen,
      toggleMobileMenu,
      closeMobileMenu,
      openShopDrawer,
      toastMessage,
      toastVisible,
      showToast,
    }),
    [
      cart,
      totalCount,
      subtotal,
      hydrated,
      categories,
      products,
      featuredProducts,
      storeConfig,
      getProductById,
      getCategoryById,
      getProductCountByCategory,
      refreshCatalog,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      drawerOpen,
      toggleDrawer,
      closeDrawer,
      mobileMenuOpen,
      toggleMobileMenu,
      closeMobileMenu,
      openShopDrawer,
      toastMessage,
      toastVisible,
      showToast,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
