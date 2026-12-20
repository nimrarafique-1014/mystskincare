import "dotenv/config";
import { prisma } from "../src/lib/prisma.js";
import { hashPassword } from "../src/lib/auth.js";

const SEED_CATEGORIES = [
  {
    id: "face",
    name: "Face",
    bl: "Cleansers, serums and moisturizers",
    image: "/images/face.jpg",
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "body",
    name: "Body",
    bl: "Washes, lotions and oils",
    image: "/images/body.jpg",
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "hair",
    name: "Hair",
    bl: "Shampoos, masks and treatments",
    image: "/images/hair.jpg",
    sortOrder: 3,
    isActive: true,
  },
  {
    id: "sun",
    name: "Sun Protection",
    bl: "Daily SPF essentials",
    image: "/images/sun.jpg",
    sortOrder: 4,
    isActive: true,
  },
  {
    id: "eyes",
    name: "Eyes",
    bl: "Creams and treatments",
    image: null,
    sortOrder: 5,
    isActive: true,
  },
  {
    id: "lips",
    name: "Lips",
    bl: "Balms and scrubs",
    image: null,
    sortOrder: 6,
    isActive: true,
  },
];

const SEED_PRODUCTS = [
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
    was: null,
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
    sortOrder: 1,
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
    sortOrder: 2,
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
    was: null,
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
    sortOrder: 3,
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
    was: null,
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
    sortOrder: 4,
  },
];

async function main() {
  for (const cat of SEED_CATEGORIES) {
    await prisma.category.upsert({
      where: { id: cat.id },
      update: {
        name: cat.name,
        bl: cat.bl,
        image: cat.image,
        sortOrder: cat.sortOrder,
        isActive: cat.isActive,
      },
      create: cat,
    });
  }

  // Remove any old dummy products so only the 4 document products remain
  const keepIds = SEED_PRODUCTS.map((p) => p.id);
  await prisma.product.deleteMany({
    where: { id: { notIn: keepIds } },
  });

  for (const prod of SEED_PRODUCTS) {
    const { gallery, ...rest } = prod;
    await prisma.product.upsert({
      where: { id: prod.id },
      update: {
        ...rest,
        galleryJson: JSON.stringify(gallery),
      },
      create: {
        ...rest,
        galleryJson: JSON.stringify(gallery),
      },
    });
  }

  const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? "";
  const adminName = process.env.ADMIN_NAME ?? "MYST Admin";

  if (!adminEmail || adminPassword.length < 10) {
    throw new Error(
      "ADMIN_EMAIL and strong ADMIN_PASSWORD (min 10 chars) must be set in backend/.env"
    );
  }

  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash: hashPassword(adminPassword),
    },
    create: {
      email: adminEmail,
      name: adminName,
      passwordHash: hashPassword(adminPassword),
      role: "ADMIN",
    },
  });

  await prisma.storeSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      storeName: process.env.STORE_NAME ?? "MYST Skin Care",
      currency: process.env.CURRENCY_SYMBOL ?? "PKR ",
      freeShippingThreshold: Number(process.env.FREE_SHIPPING_THRESHOLD ?? "3500"),
      shippingFee: Number(process.env.SHIPPING_FEE ?? "250"),
      announcementText:
        process.env.ANNOUNCEMENT_TEXT ??
        "Free shipping on orders over PKR 3,500 · Natural care for everyday skin",
      bankName: process.env.BANK_NAME ?? "HBL",
      bankTitle: process.env.BANK_TITLE ?? "Muhammad Aaiz",
      bankIban: process.env.BANK_IBAN ?? "PK20HABB0024567000609203",
      easypaisaTitle: process.env.EASYPAISA_TITLE ?? "Muhammad Aiz ur Rehman",
      easypaisaNumber: process.env.EASYPAISA_NUMBER ?? "03430556362",
    },
  });

  console.log(
    `Seeded ${SEED_CATEGORIES.length} categories, ${SEED_PRODUCTS.length} products, store settings, and admin account (${adminEmail}).`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
