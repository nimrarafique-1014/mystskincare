import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { prisma } from "../lib/prisma.js";
import { requireAdmin, type AuthenticatedRequest } from "../lib/auth.js";
import {
  getLiveStoreSettings,
  getStoreConfig,
  serializeCategory,
  serializeOrder,
  serializeProduct,
  serializeStoreSettings,
  slugify,
} from "../lib/serialize.js";
import {
  getSmtpSummary,
  isSmtpEnabled,
  renderEmailTemplatePreview,
  sendOrderStatusUpdateEmail,
  verifySmtpConnection,
  type EmailPreviewKind,
} from "../services/mailer.js";
import {
  buildExportFilename,
  buildOrdersExcelBuffer,
  buildOrderWhereClause,
  extractUniqueCities,
  parseOrderFilters,
  serializeAndSummarizeOrders,
} from "../services/orderExport.js";
import {
  isCloudinaryEnabled,
  uploadBufferToCloudinary,
} from "../services/cloudinary.js";

export const adminRouter = Router();
adminRouter.use(requireAdmin);

const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(new Error("Only JPG, PNG, and WEBP images are allowed"));
      return;
    }
    cb(null, true);
  },
});

const ALLOWED_ORDER_STATUSES = new Set([
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "REJECTED",
  "CANCELLED",
]);

const ALLOWED_MOODS = new Set(["cleanse", "treat", "moisturize"]);

adminRouter.get("/dashboard", async (_req: AuthenticatedRequest, res) => {
  try {
    const [
      totalProducts,
      inStockCount,
      outOfStockCount,
      featuredCount,
      totalCategories,
      orders,
      totalSubscribers,
      outOfStockProducts,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: { inStock: true } }),
      prisma.product.count({ where: { inStock: false } }),
      prisma.product.count({ where: { featured: true } }),
      prisma.category.count(),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        include: { items: true },
      }),
      prisma.subscriber.count(),
      prisma.product.findMany({
        where: { inStock: false },
        orderBy: { updatedAt: "desc" },
        take: 6,
      }),
    ]);

    const nonCancelledOrders = orders.filter((o) => o.status !== "CANCELLED");
    const totalRevenue = Number(
      nonCancelledOrders.reduce((sum, o) => sum + o.total, 0).toFixed(2)
    );
    const pendingOrders = orders.filter((o) => o.status === "PENDING").length;
    const live = await getLiveStoreSettings();

    res.json({
      stats: {
        totalProducts,
        inStockCount,
        outOfStockCount,
        featuredCount,
        totalCategories,
        totalOrders: orders.length,
        pendingOrders,
        totalRevenue,
        totalSubscribers,
      },
      recentOrders: orders.slice(0, 6).map(serializeOrder),
      outOfStockProducts: outOfStockProducts.map(serializeProduct),
      storeConfig: live.storeConfig,
      storeSettings: live.storeSettings,
      smtpEnabled: isSmtpEnabled(),
      smtpSummary: getSmtpSummary(),
      cloudinaryEnabled: isCloudinaryEnabled(),
    });
  } catch (err) {
    console.error("GET /admin/dashboard error:", err);
    res.status(500).json({ error: "Failed to load dashboard overview" });
  }
});

adminRouter.post("/settings/test-smtp", async (_req, res) => {
  const result = await verifySmtpConnection();
  res.status(result.ok ? 200 : 400).json(result);
});

const EMAIL_PREVIEW_KINDS = new Set<EmailPreviewKind>([
  "order-customer",
  "order-admin",
  "status-update",
  "welcome",
]);

adminRouter.get("/store-settings", async (_req, res) => {
  try {
    const live = await getLiveStoreSettings();
    res.json({ storeSettings: live.storeSettings, storeConfig: live.storeConfig });
  } catch (err) {
    console.error("GET /admin/store-settings error:", err);
    res.status(500).json({ error: "Failed to load store settings" });
  }
});

adminRouter.put("/store-settings", async (req, res) => {
  try {
    const body = req.body ?? {};
    const storeName = String(body.storeName ?? "").trim().slice(0, 80) || "MYST Skin Care";
    const rawCurrency = typeof body.currency === "string" ? body.currency : "PKR ";
    const currency = rawCurrency.trim() ? `${rawCurrency.trim()} ` : "PKR ";
    const freeShippingThreshold = Number(body.freeShippingThreshold);
    const shippingFee = Number(body.shippingFee);
    const announcementText = String(body.announcementText ?? "").trim().slice(0, 200);
    const bankName = String(body.bankName ?? "").trim().slice(0, 60);
    const bankTitle = String(body.bankTitle ?? "").trim().slice(0, 120);
    const bankIban = String(body.bankIban ?? "").trim().slice(0, 60);
    const easypaisaTitle = String(body.easypaisaTitle ?? "").trim().slice(0, 120);
    const easypaisaNumber = String(body.easypaisaNumber ?? "").trim().slice(0, 30);

    if (
      !Number.isFinite(freeShippingThreshold) ||
      freeShippingThreshold < 0 ||
      !Number.isFinite(shippingFee) ||
      shippingFee < 0
    ) {
      res.status(400).json({
        error: "Shipping fee and free shipping threshold must be 0 or greater",
      });
      return;
    }

    if (!announcementText) {
      res.status(400).json({ error: "Announcement bar text is required" });
      return;
    }

    const saved = await prisma.storeSettings.upsert({
      where: { id: "default" },
      update: {
        storeName,
        currency,
        freeShippingThreshold,
        shippingFee,
        announcementText,
        bankName,
        bankTitle,
        bankIban,
        easypaisaTitle,
        easypaisaNumber,
      },
      create: {
        id: "default",
        storeName,
        currency,
        freeShippingThreshold,
        shippingFee,
        announcementText,
        bankName,
        bankTitle,
        bankIban,
        easypaisaTitle,
        easypaisaNumber,
      },
    });

    res.json({
      storeSettings: serializeStoreSettings(saved),
      storeConfig: getStoreConfig(saved),
      message: "Store settings saved successfully",
    });
  } catch (err) {
    console.error("PUT /admin/store-settings error:", err);
    res.status(500).json({ error: "Failed to save store settings" });
  }
});

adminRouter.get("/settings/email-preview/:type", async (req, res) => {
  const kind = req.params.type as EmailPreviewKind;
  if (!EMAIL_PREVIEW_KINDS.has(kind)) {
    res.status(400).json({ error: "Invalid email template type" });
    return;
  }
  const statusParam =
    typeof req.query.status === "string" && ALLOWED_ORDER_STATUSES.has(req.query.status.trim().toUpperCase())
      ? req.query.status.trim().toUpperCase()
      : undefined;
  const preview = await renderEmailTemplatePreview(kind, statusParam);
  res.json(preview);
});

adminRouter.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "No image file provided" });
      return;
    }

    if (isCloudinaryEnabled()) {
      const uploaded = await uploadBufferToCloudinary(req.file.buffer);
      res.status(201).json({
        url: uploaded.url,
        publicId: uploaded.publicId,
        storage: "cloudinary",
      });
      return;
    }

    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }
    const ext = path.extname(req.file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : ".png";
    const filename = `myst-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${safeExt}`;
    await fs.promises.writeFile(path.join(UPLOAD_DIR, filename), req.file.buffer);
    res.status(201).json({ url: `/uploads/${filename}`, storage: "local" });
  } catch (err) {
    console.error("POST /admin/upload error:", err);
    res.status(500).json({
      error: err instanceof Error ? err.message : "Image upload failed",
    });
  }
});

/* ---------------- PRODUCTS CRUD ---------------- */

adminRouter.get("/products", async (req, res) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
    const cat = typeof req.query.cat === "string" ? req.query.cat : "all";
    const step = typeof req.query.step === "string" ? req.query.step : "all";
    const stock = typeof req.query.stock === "string" ? req.query.stock : "all";
    const featured = typeof req.query.featured === "string" ? req.query.featured : "all";

    const products = await prisma.product.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });

    let list = products.map(serializeProduct);
    if (cat !== "all") list = list.filter((p) => p.cat === cat);
    if (step !== "all") {
      list = list.filter((p) => p.step.toLowerCase().includes(step.toLowerCase()));
    }
    if (stock === "in") list = list.filter((p) => p.inStock);
    if (stock === "out") list = list.filter((p) => !p.inStock);
    if (featured === "yes") list = list.filter((p) => p.featured);
    if (featured === "no") list = list.filter((p) => !p.featured);
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q)
      );
    }

    res.json({ products: list });
  } catch (err) {
    console.error("GET /admin/products error:", err);
    res.status(500).json({ error: "Failed to load products" });
  }
});

function parseProductPayload(body: Record<string, unknown>) {
  const name = String(body.name ?? "").trim();
  const requestedId = String(body.id ?? "").trim();
  const id = slugify(requestedId || name);
  const cat = String(body.cat ?? "").trim();
  const type = String(body.type ?? "").trim();
  const step = String(body.step ?? "01 · Cleanse").trim();
  const rawMood = String(body.mood ?? "cleanse").trim().toLowerCase();
  const mood = ALLOWED_MOODS.has(rawMood) ? rawMood : "cleanse";
  const price = Number(body.price);
  const rawWas = body.was === "" || body.was === null || body.was === undefined ? null : Number(body.was);
  const was = rawWas !== null && !Number.isNaN(rawWas) && rawWas > 0 ? rawWas : null;
  const size = String(body.size ?? "").trim();
  const image = body.image ? String(body.image).trim() : null;
  const cutoutImage = body.cutoutImage ? String(body.cutoutImage).trim() : null;
  const desc = String(body.desc ?? "").trim();
  const ing = String(body.ing ?? "").trim();
  const how = String(body.how ?? "").trim();
  const featured = Boolean(body.featured);
  const inStock = body.inStock === undefined ? true : Boolean(body.inStock);
  const stockCount = Math.max(0, Math.floor(Number(body.stockCount ?? (inStock ? 25 : 0)) || 0));
  const sortOrder = Math.floor(Number(body.sortOrder ?? 0) || 0);

  let gallery: string[] = [];
  if (Array.isArray(body.gallery)) {
    gallery = body.gallery
      .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
      .map((x) => x.trim());
  } else if (typeof body.gallery === "string" && body.gallery.trim()) {
    gallery = body.gallery
      .split(/\r?\n|,/)
      .map((x) => x.trim())
      .filter(Boolean);
  }
  if (!gallery.length && image) {
    gallery = [image];
  }

  return {
    id,
    name,
    cat,
    type,
    step,
    mood,
    featured,
    inStock: stockCount === 0 ? false : inStock,
    stockCount,
    price,
    was,
    size,
    image,
    cutoutImage,
    galleryJson: JSON.stringify(gallery),
    desc,
    ing,
    how,
    sortOrder,
  };
}

adminRouter.post("/products", async (req, res) => {
  try {
    const data = parseProductPayload(req.body ?? {});
    if (
      !data.id ||
      !data.name ||
      !data.cat ||
      !data.type ||
      !data.size ||
      !data.cutoutImage ||
      !data.desc ||
      !data.ing ||
      !data.how ||
      Number.isNaN(data.price) ||
      data.price <= 0
    ) {
      res.status(400).json({
        error:
          "Please fill in all required product fields, a valid price, and the Card Cutout Image (no-background PNG)",
      });
      return;
    }

    const [catExists, dup] = await Promise.all([
      prisma.category.findUnique({ where: { id: data.cat } }),
      prisma.product.findUnique({ where: { id: data.id } }),
    ]);

    if (!catExists) {
      res.status(400).json({ error: "Selected category does not exist" });
      return;
    }
    if (dup) {
      res.status(409).json({ error: `A product with slug "${data.id}" already exists` });
      return;
    }

    const created = await prisma.product.create({ data });
    res.status(201).json({ product: serializeProduct(created) });
  } catch (err) {
    console.error("POST /admin/products error:", err);
    res.status(500).json({ error: "Failed to create product" });
  }
});

adminRouter.put("/products/:id", async (req, res) => {
  try {
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const parsed = parseProductPayload({ ...req.body, id: existing.id });
    if (
      !parsed.name ||
      !parsed.cat ||
      !parsed.type ||
      !parsed.size ||
      !parsed.cutoutImage ||
      !parsed.desc ||
      !parsed.ing ||
      !parsed.how ||
      Number.isNaN(parsed.price) ||
      parsed.price <= 0
    ) {
      res.status(400).json({
        error:
          "Please complete all required product fields, a valid price, and the Card Cutout Image (no-background PNG)",
      });
      return;
    }

    const catExists = await prisma.category.findUnique({ where: { id: parsed.cat } });
    if (!catExists) {
      res.status(400).json({ error: "Selected category does not exist" });
      return;
    }

    const { id: _ignoreId, ...updateFields } = parsed;
    const updated = await prisma.product.update({
      where: { id: existing.id },
      data: updateFields,
    });

    res.json({ product: serializeProduct(updated) });
  } catch (err) {
    console.error("PUT /admin/products/:id error:", err);
    res.status(500).json({ error: "Failed to update product" });
  }
});

adminRouter.patch("/products/:id/status", async (req, res) => {
  try {
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const data: { inStock?: boolean; stockCount?: number; featured?: boolean } = {};
    if (typeof req.body?.inStock === "boolean") {
      data.inStock = req.body.inStock;
      if (req.body.inStock && existing.stockCount <= 0) {
        data.stockCount = 20;
      }
    }
    if (typeof req.body?.featured === "boolean") {
      data.featured = req.body.featured;
    }

    const updated = await prisma.product.update({
      where: { id: existing.id },
      data,
    });
    res.json({ product: serializeProduct(updated) });
  } catch (err) {
    console.error("PATCH /admin/products/:id/status error:", err);
    res.status(500).json({ error: "Failed to update product status" });
  }
});

adminRouter.delete("/products/:id", async (req, res) => {
  try {
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    await prisma.product.delete({ where: { id: existing.id } });
    res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /admin/products/:id error:", err);
    res.status(500).json({ error: "Failed to delete product" });
  }
});

/* ---------------- CATEGORIES CRUD ---------------- */

adminRouter.get("/categories", async (_req, res) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { products: true } } },
    });
    res.json({ categories: categories.map(serializeCategory) });
  } catch (err) {
    console.error("GET /admin/categories error:", err);
    res.status(500).json({ error: "Failed to load categories" });
  }
});

adminRouter.post("/categories", async (req, res) => {
  try {
    const name = String(req.body?.name ?? "").trim();
    const id = slugify(String(req.body?.id ?? "") || name);
    const bl = String(req.body?.bl ?? "").trim();
    const image = req.body?.image ? String(req.body.image).trim() : null;
    const sortOrder = Math.floor(Number(req.body?.sortOrder ?? 0) || 0);
    const isActive = req.body?.isActive === undefined ? true : Boolean(req.body.isActive);

    if (!id || !name || !bl) {
      res.status(400).json({ error: "Category name, slug, and description are required" });
      return;
    }

    const dup = await prisma.category.findUnique({ where: { id } });
    if (dup) {
      res.status(409).json({ error: `Category "${id}" already exists` });
      return;
    }

    const created = await prisma.category.create({
      data: { id, name, bl, image, sortOrder, isActive },
      include: { _count: { select: { products: true } } },
    });
    res.status(201).json({ category: serializeCategory(created) });
  } catch (err) {
    console.error("POST /admin/categories error:", err);
    res.status(500).json({ error: "Failed to create category" });
  }
});

adminRouter.put("/categories/:id", async (req, res) => {
  try {
    const existing = await prisma.category.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: "Category not found" });
      return;
    }

    const name = String(req.body?.name ?? "").trim();
    const bl = String(req.body?.bl ?? "").trim();
    const image = req.body?.image ? String(req.body.image).trim() : null;
    const sortOrder = Math.floor(Number(req.body?.sortOrder ?? existing.sortOrder) || 0);
    const isActive =
      req.body?.isActive === undefined ? existing.isActive : Boolean(req.body.isActive);

    if (!name || !bl) {
      res.status(400).json({ error: "Category name and description are required" });
      return;
    }

    const updated = await prisma.category.update({
      where: { id: existing.id },
      data: { name, bl, image, sortOrder, isActive },
      include: { _count: { select: { products: true } } },
    });
    res.json({ category: serializeCategory(updated) });
  } catch (err) {
    console.error("PUT /admin/categories/:id error:", err);
    res.status(500).json({ error: "Failed to update category" });
  }
});

adminRouter.delete("/categories/:id", async (req, res) => {
  try {
    const count = await prisma.product.count({ where: { cat: req.params.id } });
    if (count > 0) {
      res.status(400).json({
        error: `Cannot delete category with ${count} linked product(s). Move or delete those products first.`,
      });
      return;
    }

    await prisma.category.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /admin/categories/:id error:", err);
    res.status(500).json({ error: "Failed to delete category" });
  }
});

/* ---------------- ORDERS MANAGEMENT ---------------- */

adminRouter.get("/orders", async (req, res) => {
  try {
    const filters = parseOrderFilters(
      req.query as Record<string, unknown>,
      ALLOWED_ORDER_STATUSES
    );
    const where = buildOrderWhereClause(filters);

    const [rows, cityRows] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        include: { items: true },
      }),
      prisma.order.findMany({
        select: { city: true },
        distinct: ["city"],
      }),
    ]);

    const { orders, summary } = serializeAndSummarizeOrders(rows);
    const cities = extractUniqueCities(cityRows);

    res.json({ orders, cities, summary });
  } catch (err) {
    console.error("GET /admin/orders error:", err);
    res.status(500).json({ error: "Failed to load orders" });
  }
});

adminRouter.get("/orders/export", async (req, res) => {
  try {
    const filters = parseOrderFilters(
      req.query as Record<string, unknown>,
      ALLOWED_ORDER_STATUSES
    );
    const where = buildOrderWhereClause(filters);

    const rows = await prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { items: true },
    });

    const { orders, summary } = serializeAndSummarizeOrders(rows);
    const buffer = await buildOrdersExcelBuffer(orders, filters, summary);
    const filename = buildExportFilename(filters);

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    );
    res.send(buffer);
  } catch (err) {
    console.error("GET /admin/orders/export error:", err);
    res.status(500).json({ error: "Failed to export orders Excel sheet" });
  }
});

adminRouter.get("/orders/:id", async (req, res) => {
  try {
    const order = await prisma.order.findFirst({
      where: { OR: [{ id: req.params.id }, { orderNumber: req.params.id }] },
      include: { items: true },
    });
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    res.json({ order: serializeOrder(order) });
  } catch (err) {
    console.error("GET /admin/orders/:id error:", err);
    res.status(500).json({ error: "Failed to load order" });
  }
});

adminRouter.patch("/orders/:id/status", async (req, res) => {
  try {
    const status = typeof req.body?.status === "string" ? req.body.status.trim().toUpperCase() : "";
    if (!ALLOWED_ORDER_STATUSES.has(status)) {
      res.status(400).json({ error: "Invalid order status" });
      return;
    }

    const existing = await prisma.order.findFirst({
      where: { OR: [{ id: req.params.id }, { orderNumber: req.params.id }] },
    });
    if (!existing) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    const updated = await prisma.order.update({
      where: { id: existing.id },
      data: { status },
      include: { items: true },
    });

    if (existing.status !== status) {
      try {
        await sendOrderStatusUpdateEmail({
          orderNumber: updated.orderNumber,
          customerName: updated.customerName,
          email: updated.email,
          phone: updated.phone,
          address: updated.address,
          city: updated.city,
          zip: updated.zip,
          notes: updated.notes,
          subtotal: updated.subtotal,
          shipping: updated.shipping,
          total: updated.total,
          paymentMethod: updated.paymentMethod,
          receiptUrl: updated.receiptUrl || undefined,
          senderBank: updated.senderBank || undefined,
          senderTitle: updated.senderTitle || undefined,
          senderAccount: updated.senderAccount || undefined,
          transactionId: updated.transactionId || undefined,
          status: updated.status,
          items: updated.items.map((item) => ({
            productName: item.productName,
            productSize: item.productSize,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            lineTotal: item.lineTotal,
          })),
        });
      } catch (mailErr) {
        console.error("Order status email error:", mailErr);
      }
    }

    res.json({ order: serializeOrder(updated) });
  } catch (err) {
    console.error("PATCH /admin/orders/:id/status error:", err);
    res.status(500).json({ error: "Failed to update order status" });
  }
});

/* ---------------- SUBSCRIBERS MANAGEMENT ---------------- */

adminRouter.get("/subscribers", async (req, res) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
    const subscribers = await prisma.subscriber.findMany({
      orderBy: { createdAt: "desc" },
    });

    const filtered = q
      ? subscribers.filter((s) => s.email.toLowerCase().includes(q))
      : subscribers;

    res.json({
      subscribers: filtered.map((s) => ({
        id: s.id,
        email: s.email,
        source: s.source,
        createdAt: s.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error("GET /admin/subscribers error:", err);
    res.status(500).json({ error: "Failed to load subscribers" });
  }
});

adminRouter.delete("/subscribers/:id", async (req, res) => {
  try {
    await prisma.subscriber.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /admin/subscribers/:id error:", err);
    res.status(500).json({ error: "Failed to remove subscriber" });
  }
});
