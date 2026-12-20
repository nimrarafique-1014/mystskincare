import type { Category, Product, StoreConfig } from "@/types";

export const STORE_CONFIG: StoreConfig = {
  storeName: process.env.NEXT_PUBLIC_STORE_NAME ?? "MYST Skin Care",
  currency: process.env.NEXT_PUBLIC_CURRENCY_SYMBOL ?? "PKR ",
  freeShippingThreshold: Number(
    process.env.NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD ?? "3500"
  ),
  shippingFee: Number(process.env.NEXT_PUBLIC_SHIPPING_FEE ?? "250"),
  announcementText:
    "Free shipping on orders over PKR 3,500 · Natural care for everyday skin",
};

export const CATEGORIES: Category[] = [
  {
    id: "face",
    image: "/images/face.jpg",
    name: "Face",
    bl: "Cleansers, serums and moisturizers",
  },
  {
    id: "body",
    image: "/images/body.jpg",
    name: "Body",
    bl: "Washes, lotions and oils",
  },
  {
    id: "hair",
    image: "/images/hair.jpg",
    name: "Hair",
    bl: "Shampoos, masks and treatments",
  },
  {
    id: "sun",
    image: "/images/sun.jpg",
    name: "Sun Protection",
    bl: "Daily SPF essentials",
  },
  {
    id: "eyes",
    name: "Eyes",
    bl: "Creams and treatments",
  },
  {
    id: "lips",
    name: "Lips",
    bl: "Balms and scrubs",
  },
];

export const PRODUCTS: Product[] = [
  {
    id: "sulfate-free-foaming-facewash",
    name: "Sulfate Free Foaming Facewash",
    cat: "face",
    type: "Foaming Facewash",
    step: "01 · Cleanse",
    mood: "cleanse",
    featured: true,
    inStock: true,
    stockCount: 40,
    price: 1450,
    size: "150 ml",
    image: "/images/wash.jpg",
    cutoutImage: "/images/wash-cutout.png",
    gallery: [
      "/images/wash.jpg",
      "/images/wash-cutout.png",
      "/images/wash-detail.jpg",
      "/images/body.jpg",
    ],
    desc: "A gentle sulfate-free foaming cleanser formulated with glycerin and panthenol to lift daily impurities while keeping skin calm and hydrated.",
    ing: "Aqua, Glycerin, Cocamidopropyl Betaine, Decyl Glucoside, Lauryl Glucoside, Polyacrylate Crosspolymer-6, Ethylhexylglycerin, Phenoxyethanol, Panthenol.",
    how: "Apply onto damp skin morning and night, massage gently into a soft foam, then rinse thoroughly with water.",
  },
  {
    id: "10-vitamin-c-hyaluronic-acid-serum",
    name: "10% Vitamin C & Hyaluronic Acid Serum",
    cat: "face",
    type: "Serum",
    step: "02 · Treat",
    mood: "treat",
    featured: true,
    inStock: true,
    stockCount: 35,
    price: 2200,
    was: 2600,
    size: "30 ml",
    image: "/images/serum.jpg",
    cutoutImage: "/images/serum-cutout.png",
    gallery: [
      "/images/serum.jpg",
      "/images/serum-cutout.png",
      "/images/serum-detail.jpg",
      "/images/face.jpg",
    ],
    desc: "A lightweight brightening antioxidant serum powered by 10% Vitamin C and Sodium Hyaluronate to boost radiance and lock in deep hydration.",
    ing: "Aqua, Sodium Ascorbyl Phosphate, Ethylhexylglycerin, Phenoxyethanol, Sodium Hyaluronate, Disodium EDTA.",
    how: "Apply 3 to 4 drops onto clean, dry skin every morning before moisturizer and sunscreen.",
  },
  {
    id: "kojic-acid-brightening-cream",
    name: "Kojic Acid Brightening Cream",
    cat: "face",
    type: "Brightening Cream",
    step: "03 · Moisturize",
    mood: "moisturize",
    featured: true,
    inStock: true,
    stockCount: 30,
    price: 1950,
    size: "50 ml",
    image: "/images/cream.jpg",
    cutoutImage: "/images/cream-cutout.png",
    gallery: [
      "/images/cream.jpg",
      "/images/cream-cutout.png",
      "/images/cream-detail.jpg",
      "/images/story.jpg",
    ],
    desc: "A nourishing brightening cream enriched with Kojic Acid Dipalmitate and glycerin to visibly even skin tone while leaving skin soft and supple.",
    ing: "Aqua, PPG-15 Stearyl Ether, Cetearyl Alcohol, Ceteareth-20, Kojic Acid Dipalmitate, Glycerin, Dimethicone, Stearic Acid, Propylene Glycol, Ethylhexylglycerin, Phenoxyethanol, Carbomer, Xanthan Gum, Triethanolamine.",
    how: "Smooth an even layer onto clean face and neck morning and night after your serum.",
  },
  {
    id: "oil-free-sunscreen-spf-30",
    name: "Oil Free Sunscreen SPF 30",
    cat: "face",
    type: "Sunscreen SPF 30",
    step: "03 · Moisturize",
    mood: "moisturize",
    featured: false,
    inStock: true,
    stockCount: 35,
    price: 1750,
    size: "50 ml",
    image: "/images/sun.jpg",
    cutoutImage: "/images/wash-cutout.png",
    gallery: [
      "/images/sun.jpg",
      "/images/wash-cutout.png",
      "/images/cream-detail.jpg",
      "/images/face.jpg",
    ],
    desc: "A breathable oil-free daily broad-spectrum SPF 30 formula that shields skin from UVA and UVB rays with zero greasy residue.",
    ing: "Aqua, Octocrylene, Octisalate, Cetearyl Alcohol, Ceteareth-20, Glycerin, Butylmethoxydibenzoylmethane, Diethylamino Hydroxybenzoyl Hexyl Benzoate, Dimethicone, Ethylhexylglycerin, Phenoxyethanol, PPG-15 Stearyl Ether, Triethanolamine, Carbomer.",
    how: "Apply generously across face and neck 15 minutes before sun exposure, and reapply every 2 hours as needed.",
  },
];

export const FEATURED_PRODUCTS: Product[] = PRODUCTS.filter((p) => p.featured);

export function getCategories(): Category[] {
  return CATEGORIES;
}

export function getCategoryById(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function getProducts(): Product[] {
  return PRODUCTS;
}

export function getProductsByCategory(categoryId: string): Product[] {
  return PRODUCTS.filter((p) => p.cat === categoryId);
}

export function getProductById(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function getProductCountByCategory(categoryId: string): number {
  return PRODUCTS.filter((p) => p.cat === categoryId).length;
}
