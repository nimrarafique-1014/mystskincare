import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import {
  SESSION_COOKIE_NAME,
  signOrderAccessToken,
  signReceiptToken,
  verifyOrderAccessToken,
  verifyReceiptToken,
  verifySessionToken,
} from "../lib/auth.js";
import { createRateLimiter } from "../lib/rateLimit.js";
import { prisma } from "../lib/prisma.js";
import {
  getLiveStoreSettings,
  serializeCategory,
  serializeOrder,
  serializeProduct,
} from "../lib/serialize.js";
import {
  isCloudinaryEnabled,
  uploadBufferToCloudinary,
} from "../services/cloudinary.js";
import {
  sendOrderConfirmationEmails,
  sendSubscriberWelcomeEmail,
} from "../services/mailer.js";

const RECEIPT_DIR = path.resolve(process.cwd(), "uploads", "receipts");
const ALLOWED_RECEIPT_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".pdf"]);
const ALLOWED_RECEIPT_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const receiptUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = (file.mimetype || "").toLowerCase();
    if (!ALLOWED_RECEIPT_EXTS.has(ext) || !ALLOWED_RECEIPT_MIMES.has(mime)) {
      cb(new Error("Only JPG, PNG, WEBP images or PDF receipts are allowed"));
      return;
    }
    cb(null, true);
  },
});

const receiptUploadLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many receipt uploads. Please wait a few minutes and try again." },
});

const orderCreateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many order attempts. Please wait a few minutes and try again." },
});

const subscriberLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many subscription requests. Please try again shortly." },
});

const orderLookupLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many order lookup attempts. Please wait a few minutes." },
});

function isAllowedServerReceiptUrl(url: string): boolean {
  if (url.startsWith("/uploads/receipts/")) return true;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  if (!cloudName) return false;
  const folder = process.env.CLOUDINARY_FOLDER?.trim() || "myst-skin-care";
  return url.startsWith(`https://res.cloudinary.com/${cloudName}/`) && url.includes(`/${folder}/receipts/`);
}

function maskEmailAddress(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, 2);
  return `${prefix}***@${domain}`;
}

export const publicRouter = Router();

publicRouter.get("/health", (_req, res) => {
  res.json({ ok: true, service: "myst-backend", timestamp: new Date().toISOString() });
});

publicRouter.get("/catalog", async (_req, res) => {
  try {
    const [categories, products, live] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: { _count: { select: { products: true } } },
      }),
      prisma.product.findMany({
        where: { category: { isActive: true } },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      }),
      getLiveStoreSettings(),
    ]);

    const serializedProducts = products.map(serializeProduct);
    res.json({
      categories: categories.map(serializeCategory),
      products: serializedProducts,
      featuredProducts: serializedProducts.filter((p) => p.featured),
      storeConfig: live.storeConfig,
    });
  } catch (err) {
    console.error("GET /catalog error:", err);
    res.status(500).json({ error: "Failed to load catalog" });
  }
});

publicRouter.get("/categories", async (_req, res) => {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { products: true } } },
    });
    res.json({ categories: categories.map(serializeCategory) });
  } catch (err) {
    console.error("GET /categories error:", err);
    res.status(500).json({ error: "Failed to load categories" });
  }
});

publicRouter.get("/categories/:slug", async (req, res) => {
  try {
    const category = await prisma.category.findFirst({
      where: { id: req.params.slug, isActive: true },
      include: { _count: { select: { products: true } } },
    });
    if (!category) {
      res.status(404).json({ error: "Category not found" });
      return;
    }

    const products = await prisma.product.findMany({
      where: { cat: category.id },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });

    res.json({
      category: serializeCategory(category),
      products: products.map(serializeProduct),
    });
  } catch (err) {
    console.error("GET /categories/:slug error:", err);
    res.status(500).json({ error: "Failed to load category" });
  }
});

publicRouter.get("/products", async (req, res) => {
  try {
    const category = typeof req.query.category === "string" ? req.query.category : undefined;
    const step = typeof req.query.step === "string" ? req.query.step : undefined;
    const price = typeof req.query.price === "string" ? req.query.price : undefined;
    const sort = typeof req.query.sort === "string" ? req.query.sort : undefined;
    const featured = req.query.featured === "true";
    const inStockOnly = req.query.inStock === "true";
    const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";

    const products = await prisma.product.findMany({
      where: {
        category: { isActive: true },
        ...(category ? { cat: category } : {}),
        ...(featured ? { featured: true } : {}),
        ...(inStockOnly ? { inStock: true } : {}),
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });

    let list = products.map(serializeProduct);
    if (step && step !== "all") {
      list = list.filter((p) => p.step.toLowerCase().includes(step.toLowerCase()));
    }
    if (price === "u") list = list.filter((p) => p.price < 1800);
    if (price === "m") list = list.filter((p) => p.price >= 1800 && p.price <= 2000);
    if (price === "o") list = list.filter((p) => p.price > 2000);
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q) ||
          p.desc.toLowerCase().includes(q)
      );
    }

    if (sort === "l") list.sort((a, b) => a.price - b.price);
    if (sort === "h") list.sort((a, b) => b.price - a.price);
    if (sort === "a") list.sort((a, b) => a.name.localeCompare(b.name));

    res.json({ products: list });
  } catch (err) {
    console.error("GET /products error:", err);
    res.status(500).json({ error: "Failed to load products" });
  }
});

publicRouter.get("/products/:slug", async (req, res) => {
  try {
    const product = await prisma.product.findFirst({
      where: { id: req.params.slug, category: { isActive: true } },
    });
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const [category, related, live] = await Promise.all([
      prisma.category.findUnique({ where: { id: product.cat } }),
      prisma.product.findMany({
        where: {
          id: { not: product.id },
          featured: true,
          category: { isActive: true },
        },
        orderBy: { sortOrder: "asc" },
        take: 3,
      }),
      getLiveStoreSettings(),
    ]);

    res.json({
      product: serializeProduct(product),
      category: category ? serializeCategory(category) : null,
      related: related.map(serializeProduct),
      storeConfig: live.storeConfig,
    });
  } catch (err) {
    console.error("GET /products/:slug error:", err);
    res.status(500).json({ error: "Failed to load product" });
  }
});

publicRouter.post("/subscribers", subscriberLimiter, async (req, res) => {
  try {
    const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      res.status(400).json({ error: "Please enter a valid email address" });
      return;
    }

    const existing = await prisma.subscriber.findUnique({ where: { email: rawEmail } });
    if (existing) {
      res.json({
        ok: true,
        alreadySubscribed: true,
        message: "You are already subscribed",
      });
      return;
    }

    await prisma.subscriber.create({
      data: { email: rawEmail, source: "footer" },
    });

    try {
      await sendSubscriberWelcomeEmail(rawEmail);
    } catch (mailErr) {
      console.error("Subscriber welcome email error:", mailErr);
    }

    res.status(201).json({
      ok: true,
      alreadySubscribed: false,
      message: "Thank you for subscribing",
    });
  } catch (err) {
    console.error("POST /subscribers error:", err);
    res.status(500).json({ error: "Unable to subscribe right now" });
  }
});

publicRouter.post("/orders/receipt", receiptUploadLimiter, (req, res) => {
  receiptUpload.single("receipt")(req, res, async (uploadErr: unknown) => {
    if (uploadErr) {
      const msg =
        uploadErr instanceof Error ? uploadErr.message : "Invalid receipt file";
      res.status(400).json({ error: msg });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: "Please attach a receipt image or PDF" });
      return;
    }

    try {
      const ext = path.extname(req.file.originalname).toLowerCase() || ".jpg";
      if (isCloudinaryEnabled()) {
        const baseFolder =
          process.env.CLOUDINARY_FOLDER?.trim() || "myst-skin-care";
        const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
          folder: `${baseFolder}/receipts`,
          resourceType: ext === ".pdf" ? "auto" : "image",
        });
        res.status(201).json({
          ok: true,
          url: uploaded.url,
          receiptToken: signReceiptToken(uploaded.url),
        });
        return;
      }

      if (!fs.existsSync(RECEIPT_DIR)) {
        fs.mkdirSync(RECEIPT_DIR, { recursive: true });
      }
      const filename = `receipt-${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
      await fs.promises.writeFile(
        path.join(RECEIPT_DIR, filename),
        req.file.buffer
      );
      const localUrl = `/uploads/receipts/${filename}`;
      res.status(201).json({
        ok: true,
        url: localUrl,
        receiptToken: signReceiptToken(localUrl),
      });
    } catch (err) {
      console.error("POST /orders/receipt error:", err);
      res.status(500).json({ error: "Failed to upload payment receipt" });
    }
  });
});

publicRouter.post("/orders", orderCreateLimiter, async (req, res) => {
  try {
    const body = req.body ?? {};
    const name = String(body.name ?? "").trim().slice(0, 120);
    const email = String(body.email ?? "").trim().toLowerCase().slice(0, 160);
    const phone = String(body.phone ?? "").trim().slice(0, 30);
    const address = String(body.address ?? "").trim().slice(0, 300);
    const city = String(body.city ?? "").trim().slice(0, 80);
    const zip = String(body.zip ?? "").trim().slice(0, 20);
    const notes = String(body.notes ?? "").trim().slice(0, 500);
    const pay = body.pay === "online" ? "online" : "cod";
    const rawReceiptUrl =
      typeof body.receiptUrl === "string" ? body.receiptUrl.trim() : "";
    const rawReceiptToken =
      typeof body.receiptToken === "string" ? body.receiptToken.trim() : "";
    const receiptUrl =
      rawReceiptUrl &&
      rawReceiptUrl.length <= 500 &&
      isAllowedServerReceiptUrl(rawReceiptUrl) &&
      verifyReceiptToken(rawReceiptUrl, rawReceiptToken)
        ? rawReceiptUrl
        : "";
    const senderBank = String(body.senderBank ?? "").trim().slice(0, 80);
    const senderTitle = String(body.senderTitle ?? "").trim().slice(0, 120);
    const senderAccount = String(body.senderAccount ?? "").trim().slice(0, 80);
    const transactionId = String(body.transactionId ?? "").trim().slice(0, 80);
    const itemsInput = Array.isArray(body.items) ? body.items : [];

    if (!name || !email || !phone || !address || !city) {
      res.status(400).json({ error: "Please fill in all required contact and delivery fields" });
      return;
    }
    if (pay === "online") {
      if (!senderBank || !senderTitle || !senderAccount || !transactionId) {
        res.status(400).json({
          error:
            "Please fill in your bank/wallet name, account title, account number, and transaction ID",
        });
        return;
      }
      if (!receiptUrl) {
        res.status(400).json({
          error:
            "Please upload your payment receipt screenshot or PDF before placing an online order",
        });
        return;
      }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: "Please enter a valid email address" });
      return;
    }
    if (!itemsInput.length) {
      res.status(400).json({ error: "Your bag is empty" });
      return;
    }

    const cleanItems: { id: string; q: number }[] = itemsInput
      .map((item: { id?: unknown; q?: unknown }) => ({
        id: typeof item?.id === "string" ? item.id.trim() : "",
        q: typeof item?.q === "number" ? Math.floor(item.q) : 0,
      }))
      .filter((item: { id: string; q: number }) => item.id && item.q > 0 && item.q <= 99);

    if (!cleanItems.length) {
      res.status(400).json({ error: "No valid items in your bag" });
      return;
    }

    const productIds = [...new Set(cleanItems.map((i: { id: string }) => i.id))];
    const dbProducts = await prisma.product.findMany({
      where: { id: { in: productIds }, category: { isActive: true } },
    });
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    let subtotal = 0;
    const orderLines: {
      productId: string;
      productName: string;
      productSize: string;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
    }[] = [];

    for (const item of cleanItems) {
      const product = productMap.get(item.id);
      if (!product) {
        res.status(400).json({ error: "One or more products are no longer available" });
        return;
      }
      if (!product.inStock || product.stockCount <= 0) {
        res.status(400).json({
          error: `${product.name} is currently out of stock`,
        });
        return;
      }
      if (item.q > product.stockCount) {
        res.status(400).json({
          error: `Only ${product.stockCount} left in stock for ${product.name}`,
        });
        return;
      }

      const lineTotal = Number((product.price * item.q).toFixed(2));
      subtotal += lineTotal;
      orderLines.push({
        productId: product.id,
        productName: product.name,
        productSize: product.size,
        unitPrice: product.price,
        quantity: item.q,
        lineTotal,
      });
    }

    const { storeConfig: config } = await getLiveStoreSettings();
    subtotal = Number(subtotal.toFixed(2));
    const shipping = subtotal >= config.freeShippingThreshold ? 0 : config.shippingFee;
    const total = Number((subtotal + shipping).toFixed(2));
    const orderNumber = `MYST-${crypto.randomInt(100000, 999999)}`;

    const created = await prisma.$transaction(async (tx) => {
      for (const line of orderLines) {
        const current = await tx.product.findUnique({ where: { id: line.productId } });
        if (!current) continue;
        const nextStock = Math.max(0, current.stockCount - line.quantity);
        await tx.product.update({
          where: { id: line.productId },
          data: {
            stockCount: nextStock,
            inStock: nextStock > 0,
          },
        });
      }

      return tx.order.create({
        data: {
          orderNumber,
          customerName: name,
          email,
          phone,
          address,
          city,
          zip,
          notes,
          paymentMethod: pay,
          receiptUrl,
          senderBank: pay === "online" ? senderBank : "",
          senderTitle: pay === "online" ? senderTitle : "",
          senderAccount: pay === "online" ? senderAccount : "",
          transactionId: pay === "online" ? transactionId : "",
          status: "PENDING",
          subtotal,
          shipping,
          total,
          emailSent: false,
          items: {
            create: orderLines,
          },
        },
        include: { items: true },
      });
    });

    // Email service: skipped cleanly while SMTP_ENABLED="false"; non-blocking if SMTP fails
    try {
      const mailResult = await sendOrderConfirmationEmails({
        orderNumber: created.orderNumber,
        customerName: created.customerName,
        email: created.email,
        phone: created.phone,
        address: created.address,
        city: created.city,
        zip: created.zip,
        notes: created.notes,
        subtotal: created.subtotal,
        shipping: created.shipping,
        total: created.total,
        paymentMethod: created.paymentMethod,
        receiptUrl: created.receiptUrl || undefined,
        senderBank: created.senderBank || undefined,
        senderTitle: created.senderTitle || undefined,
        senderAccount: created.senderAccount || undefined,
        transactionId: created.transactionId || undefined,
        status: created.status,
        items: orderLines.map((l) => ({
          productName: l.productName,
          productSize: l.productSize,
          unitPrice: l.unitPrice,
          quantity: l.quantity,
          lineTotal: l.lineTotal,
        })),
      });

      if (mailResult.sent) {
        await prisma.order.update({
          where: { id: created.id },
          data: { emailSent: true },
        });
      }
    } catch (mailErr) {
      console.error("Order email delivery error:", mailErr);
    }

    res.status(201).json({
      order: serializeOrder(created),
      confirmationToken: signOrderAccessToken(created.orderNumber),
    });
  } catch (err) {
    console.error("POST /orders error:", err);
    res.status(500).json({ error: "Could not place your order. Please try again." });
  }
});

publicRouter.get("/orders/:orderNumber", orderLookupLimiter, async (req, res) => {
  try {
    const rawParam = req.params.orderNumber;
    const orderNumber = Array.isArray(rawParam) ? rawParam[0] : String(rawParam ?? "");
    const token =
      typeof req.query.token === "string" ? req.query.token.trim() : undefined;
    const adminCookie = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const isAdmin = Boolean(verifySessionToken(adminCookie));
    const isAuthorized =
      isAdmin || verifyOrderAccessToken(orderNumber, token);

    if (!isAuthorized) {
      res.status(401).json({ error: "Order access token is missing or invalid" });
      return;
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true },
    });
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    res.json({
      order: {
        id: order.orderNumber,
        name: order.customerName,
        email: isAdmin ? order.email : maskEmailAddress(order.email),
        pay: order.paymentMethod,
        hasReceipt: Boolean(order.receiptUrl),
        status: order.status,
        subtotal: order.subtotal,
        shipping: order.shipping,
        total: order.total,
        createdAt: order.createdAt.toISOString(),
        items: order.items.map((i) => ({
          name: i.productName,
          size: i.productSize,
          unitPrice: i.unitPrice,
          q: i.quantity,
          lineTotal: i.lineTotal,
        })),
      },
    });
  } catch (err) {
    console.error("GET /orders/:orderNumber error:", err);
    res.status(500).json({ error: "Failed to load order details" });
  }
});
