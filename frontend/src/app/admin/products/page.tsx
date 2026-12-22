"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { Category, Product, ProductMood } from "@/types";
import { useCart } from "@/context/CartContext";
import {
  createAdminProduct,
  deleteAdminProduct,
  getAdminCategories,
  getAdminProducts,
  patchAdminProductStatus,
  updateAdminProduct,
  uploadAdminImage,
} from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { AdminShell } from "@/components/admin/AdminShell";

interface ProductFormState {
  id: string;
  name: string;
  cat: string;
  type: string;
  step: string;
  mood: ProductMood;
  price: string;
  was: string;
  size: string;
  stockCount: string;
  sortOrder: string;
  inStock: boolean;
  featured: boolean;
  image: string;
  cutoutImage: string;
  gallery: string[];
  desc: string;
  ing: string;
  how: string;
}

function emptyForm(defaultCat: string): ProductFormState {
  return {
    id: "",
    name: "",
    cat: defaultCat,
    type: "",
    step: "01 · Cleanse",
    mood: "cleanse",
    price: "",
    was: "",
    size: "50 ml",
    stockCount: "25",
    sortOrder: "0",
    inStock: true,
    featured: false,
    image: "",
    cutoutImage: "",
    gallery: [],
    desc: "",
    ing: "",
    how: "",
  };
}

function toFormState(p: Product): ProductFormState {
  return {
    id: p.id,
    name: p.name,
    cat: p.cat,
    type: p.type,
    step: p.step,
    mood: (p.mood as ProductMood) ?? "cleanse",
    price: String(p.price),
    was: p.was ? String(p.was) : "",
    size: p.size,
    stockCount: String(p.stockCount ?? 25),
    sortOrder: String(p.sortOrder ?? 0),
    inStock: p.inStock !== false,
    featured: Boolean(p.featured),
    image: p.image ?? "",
    cutoutImage: p.cutoutImage ?? "",
    gallery: p.gallery && p.gallery.length ? p.gallery : p.image ? [p.image] : [],
    desc: p.desc,
    ing: p.ing,
    how: p.how,
  };
}

function slugifyClient(val: string) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function AdminProductsPage() {
  const { refreshCatalog, showToast } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Admin filters matching storefront
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [stepFilter, setStepFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [featuredFilter, setFeaturedFilter] = useState("all");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(() => emptyForm("face"));
  const [galleryInput, setGalleryInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [formError, setFormError] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [catsRes, prodsRes] = await Promise.all([
        getAdminCategories(),
        getAdminProducts({
          q: search,
          cat: catFilter,
          step: stepFilter,
          stock: stockFilter,
          featured: featuredFilter,
        }),
      ]);
      setCategories(catsRes.categories);
      setProducts(prodsRes.products);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [search, catFilter, stepFilter, stockFilter, featuredFilter]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm(categories[0]?.id ?? "face"));
    setGalleryInput("");
    setFormError("");
    setModalOpen(true);
  }

  function openEdit(p: Product) {
    setEditingId(p.id);
    setForm(toFormState(p));
    setGalleryInput("");
    setFormError("");
    setModalOpen(true);
  }

  async function handleFileUpload(
    file: File | undefined,
    target: "image" | "cutoutImage" | "gallery"
  ) {
    if (!file) return;
    setUploadingField(target);
    setFormError("");
    try {
      const { url } = await uploadAdminImage(file);
      if (target === "image") {
        setForm((prev) => ({
          ...prev,
          image: url,
          gallery: prev.gallery.length ? prev.gallery : [url],
        }));
      } else if (target === "cutoutImage") {
        setForm((prev) => ({ ...prev, cutoutImage: url }));
      } else {
        setForm((prev) => ({ ...prev, gallery: [...prev.gallery, url] }));
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingField(null);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (!form.cutoutImage.trim()) {
      setFormError(
        "Please upload or enter the Product Card Cutout Image (PNG without background)."
      );
      return;
    }
    setSaving(true);
    setFormError("");

    const payload = {
      id: form.id.trim() || slugifyClient(form.name),
      name: form.name.trim(),
      cat: form.cat,
      type: form.type.trim(),
      step: form.step,
      mood: form.mood,
      price: Number(form.price),
      was: form.was.trim() ? Number(form.was) : undefined,
      size: form.size.trim(),
      stockCount: Number(form.stockCount || "0"),
      sortOrder: Number(form.sortOrder || "0"),
      inStock: form.inStock,
      featured: form.featured,
      image: form.image.trim() || undefined,
      cutoutImage: form.cutoutImage.trim() || undefined,
      gallery: form.gallery,
      desc: form.desc.trim(),
      ing: form.ing.trim(),
      how: form.how.trim(),
    };

    try {
      if (editingId) {
        await updateAdminProduct(editingId, payload);
        showToast("Product updated & synced with store");
      } else {
        await createAdminProduct(payload);
        showToast("Product created & synced with store");
      }
      setModalOpen(false);
      await loadAll();
      await refreshCatalog();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save product"
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStock(p: Product) {
    try {
      await patchAdminProductStatus(p.id, { inStock: !(p.inStock !== false) });
      await loadAll();
      await refreshCatalog();
      showToast(`${p.name} stock updated`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update stock");
    }
  }

  async function toggleFeatured(p: Product) {
    try {
      await patchAdminProductStatus(p.id, { featured: !p.featured });
      await loadAll();
      await refreshCatalog();
      showToast(`${p.name} bestseller status updated`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update bestseller flag"
      );
    }
  }

  async function handleDelete(p: Product) {
    if (!window.confirm(`Delete "${p.name}" from the catalog?`)) return;
    try {
      await deleteAdminProduct(p.id);
      await loadAll();
      await refreshCatalog();
      showToast(`Deleted "${p.name}"`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete product");
    }
  }

  return (
    <AdminShell
      title="Products Catalog"
      actions={
        <button type="button" className="adm-btn" onClick={openCreate}>
          + Add Product
        </button>
      }
    >
      {error ? <div className="adm-error">{error}</div> : null}

      <div className="adm-panel">
        <div className="adm-filters">
          <input
            className="adm-input"
            type="search"
            placeholder="Search product name, slug, or type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="adm-select"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            className="adm-select"
            value={stepFilter}
            onChange={(e) => setStepFilter(e.target.value)}
            aria-label="Filter by routine step"
          >
            <option value="all">All Routine Steps</option>
            <option value="Cleanse">01 · Cleanse</option>
            <option value="Treat">02 · Treat</option>
            <option value="Moisturize">03 · Moisturize</option>
          </select>
          <select
            className="adm-select"
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            aria-label="Filter by stock status"
          >
            <option value="all">All Stock Status</option>
            <option value="in">In Stock Only</option>
            <option value="out">Out of Stock Only</option>
          </select>
          <select
            className="adm-select"
            value={featuredFilter}
            onChange={(e) => setFeaturedFilter(e.target.value)}
            aria-label="Filter by bestseller status"
          >
            <option value="all">All Products</option>
            <option value="yes">Best Sellers Only</option>
            <option value="no">Non-Featured</option>
          </select>
        </div>

        {loading ? (
          <p style={{ color: "var(--mut)" }}>Loading products...</p>
        ) : !products.length ? (
          <p style={{ color: "var(--mut)" }}>
            No products matched your selected filters.
          </p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category &amp; Step</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Best Seller</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const catName =
                    categories.find((c) => c.id === p.cat)?.name ?? p.cat;
                  const available = p.inStock !== false;
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="adm-prod-cell">
                          <div className="adm-thumb">
                            <img
                              src={
                                p.cutoutImage ??
                                p.image ??
                                "/images/monogram.png"
                              }
                              alt={p.name}
                            />
                          </div>
                          <div>
                            <b>{p.name}</b>
                            <small>
                              {p.type} · {p.size}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>{catName}</div>
                        <small style={{ color: "var(--mut)" }}>{p.step}</small>
                      </td>
                      <td>
                        <b>{formatMoney(p.price)}</b>
                        {p.was ? (
                          <small
                            style={{
                              display: "block",
                              color: "var(--mut)",
                              textDecoration: "line-through",
                            }}
                          >
                            {formatMoney(p.was)}
                          </small>
                        ) : null}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={
                            available ? "adm-pill ok" : "adm-pill bad"
                          }
                          onClick={() => void toggleStock(p)}
                          title="Click to toggle In Stock / Out of Stock"
                        >
                          {available
                            ? `In Stock (${p.stockCount ?? 25})`
                            : "Out of Stock"}
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={
                            p.featured ? "adm-pill warn" : "adm-pill mut"
                          }
                          onClick={() => void toggleFeatured(p)}
                        >
                          {p.featured ? "Best Seller" : "Standard"}
                        </button>
                      </td>
                      <td>
                        <div className="adm-actions">
                          <button
                            type="button"
                            className="adm-btn o sm"
                            onClick={() => openEdit(p)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="adm-btn danger sm"
                            onClick={() => void handleDelete(p)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen ? (
        <div
          className="adm-modal-ov"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-head">
              <h3>{editingId ? `Edit ${form.name}` : "Add New Product"}</h3>
              <button
                type="button"
                className="adm-modal-x"
                onClick={() => !saving && setModalOpen(false)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            {formError ? <div className="adm-error">{formError}</div> : null}

            <form onSubmit={handleSave} className="adm-form-grid">
              <div className="adm-field">
                <label>Product Name *</label>
                <input
                  className="adm-input"
                  required
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      name,
                      id: editingId ? prev.id : slugifyClient(name),
                    }));
                  }}
                />
              </div>

              <div className="adm-field">
                <label>URL Slug *</label>
                <input
                  className="adm-input"
                  required
                  disabled={Boolean(editingId)}
                  value={form.id}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      id: slugifyClient(e.target.value),
                    }))
                  }
                  placeholder="gentle-face-wash"
                />
              </div>

              <div className="adm-field">
                <label>Category *</label>
                <select
                  className="adm-select"
                  required
                  value={form.cat}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, cat: e.target.value }))
                  }
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="adm-field">
                <label>Product Type *</label>
                <input
                  className="adm-input"
                  required
                  value={form.type}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, type: e.target.value }))
                  }
                  placeholder="Serum, Face Wash, Moisturizer..."
                />
              </div>

              <div className="adm-field">
                <label>Routine Step (Filter) *</label>
                <select
                  className="adm-select"
                  value={form.step}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, step: e.target.value }))
                  }
                >
                  <option value="01 · Cleanse">01 · Cleanse</option>
                  <option value="02 · Treat">02 · Treat</option>
                  <option value="03 · Moisturize">03 · Moisturize</option>
                </select>
              </div>

              <div className="adm-field">
                <label>Gallery Theme Mood</label>
                <select
                  className="adm-select"
                  value={form.mood}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      mood: e.target.value as ProductMood,
                    }))
                  }
                >
                  <option value="cleanse">Cleanse (Olive / Soft Sage)</option>
                  <option value="treat">Treat (Warm Gold)</option>
                  <option value="moisturize">Moisturize (Stone Linen)</option>
                </select>
              </div>

              <div className="adm-field">
                <label>Price (PKR) *</label>
                <input
                  className="adm-input"
                  type="number"
                  step="1"
                  min="1"
                  required
                  value={form.price}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, price: e.target.value }))
                  }
                />
              </div>

              <div className="adm-field">
                <label>Compare-at Price / Was (PKR) (Optional)</label>
                <input
                  className="adm-input"
                  type="number"
                  step="1"
                  min="0"
                  value={form.was}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, was: e.target.value }))
                  }
                  placeholder="Optional crossed-out price"
                />
              </div>

              <div className="adm-field">
                <label>Size *</label>
                <input
                  className="adm-input"
                  required
                  value={form.size}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, size: e.target.value }))
                  }
                  placeholder="50 ml"
                />
              </div>

              <div className="adm-field">
                <label>Stock Quantity</label>
                <input
                  className="adm-input"
                  type="number"
                  min="0"
                  value={form.stockCount}
                  onChange={(e) => {
                    const stockCount = e.target.value;
                    const trimmed = stockCount.trim();
                    const num = Number(trimmed);
                    setForm((prev) => ({
                      ...prev,
                      stockCount,
                      inStock:
                        trimmed === ""
                          ? prev.inStock
                          : Number.isFinite(num) && num > 0
                            ? prev.inStock || Number(prev.stockCount) <= 0
                            : false,
                    }));
                  }}
                />
              </div>

              <div className="adm-field full">
                <div className="adm-checks">
                  <label className="adm-check">
                    <input
                      type="checkbox"
                      checked={form.inStock}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          inStock: e.target.checked,
                          stockCount:
                            e.target.checked && Number(prev.stockCount) <= 0
                              ? "20"
                              : prev.stockCount,
                        }))
                      }
                    />
                    <span>In Stock (available for customer checkout)</span>
                  </label>
                  <label className="adm-check">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          featured: e.target.checked,
                        }))
                      }
                    />
                    <span>Featured Best Seller (Home &amp; Related)</span>
                  </label>
                </div>
              </div>

              <div className="adm-field full">
                <div className="adm-img-card primary">
                  <div className="adm-img-head">
                    <div className="adm-preview-box checker">
                      <img
                        src={
                          form.cutoutImage.trim() || "/images/monogram.png"
                        }
                        alt="Card cutout preview"
                      />
                    </div>
                    <div>
                      <label style={{ marginBottom: 2 }}>
                        1. Product Card Cutout Image (No Background PNG) *
                      </label>
                      <span className="adm-help">
                        Shown first to shoppers inside the brush-stroke circle
                        on Category listings, Best Sellers, and Related cards
                        before opening Details.
                      </span>
                    </div>
                  </div>
                  <div className="adm-img-row">
                    <input
                      className="adm-input"
                      required
                      value={form.cutoutImage}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          cutoutImage: e.target.value,
                        }))
                      }
                      placeholder="/images/cream-cutout.png"
                    />
                    <label className="adm-btn o sm adm-upload-btn">
                      {uploadingField === "cutoutImage"
                        ? "Uploading..."
                        : "Upload Cutout PNG"}
                      <input
                        type="file"
                        accept=".png,.webp,.jpg,.jpeg"
                        onChange={(e) =>
                          void handleFileUpload(
                            e.target.files?.[0],
                            "cutoutImage"
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="adm-field full">
                <div className="adm-img-card">
                  <div className="adm-img-head">
                    <div className="adm-preview-box cover">
                      <img
                        src={
                          form.image.trim() ||
                          form.cutoutImage.trim() ||
                          "/images/monogram.png"
                        }
                        alt="Detail main preview"
                      />
                    </div>
                    <div>
                      <label style={{ marginBottom: 2 }}>
                        2. Product Detail &amp; Studio Main Image (Optional)
                      </label>
                      <span className="adm-help">
                        Shown on Product Details page, Hero Stack, and Shopping
                        Bag. If omitted, the cutout image is used as fallback.
                      </span>
                    </div>
                  </div>
                  <div className="adm-img-row">
                    <input
                      className="adm-input"
                      value={form.image}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, image: e.target.value }))
                      }
                      placeholder="/images/cream.jpg"
                    />
                    <label className="adm-btn o sm adm-upload-btn">
                      {uploadingField === "image"
                        ? "Uploading..."
                        : "Upload Photo"}
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        onChange={(e) =>
                          void handleFileUpload(e.target.files?.[0], "image")
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="adm-field full">
                <div className="adm-img-card">
                  <div>
                    <label style={{ marginBottom: 2 }}>
                      3. Product Detail Gallery Images (Extra Angles)
                    </label>
                    <span className="adm-help">
                      Additional studio or texture shots shown inside the
                      Product Details image slider.
                    </span>
                  </div>
                  <div className="adm-img-row">
                    <input
                      className="adm-input"
                      value={galleryInput}
                      onChange={(e) => setGalleryInput(e.target.value)}
                      placeholder="Paste image path (/images/...) and click Add"
                    />
                    <button
                      type="button"
                      className="adm-btn o sm"
                      onClick={() => {
                        const val = galleryInput.trim();
                        if (!val) return;
                        setForm((prev) => ({
                          ...prev,
                          gallery: [...prev.gallery, val],
                        }));
                        setGalleryInput("");
                      }}
                    >
                      Add URL
                    </button>
                    <label className="adm-btn o sm adm-upload-btn">
                      {uploadingField === "gallery"
                        ? "Uploading..."
                        : "Upload Photo"}
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        onChange={(e) =>
                          void handleFileUpload(e.target.files?.[0], "gallery")
                        }
                      />
                    </label>
                  </div>
                  {form.gallery.length ? (
                    <div className="adm-gallery-list">
                      {form.gallery.map((src, idx) => (
                        <div key={`${src}-${idx}`} className="adm-gal-chip">
                          <img src={src} alt="" />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                gallery: prev.gallery.filter(
                                  (_, i) => i !== idx
                                ),
                              }))
                            }
                            aria-label="Remove image"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="adm-field full">
                <label>Description *</label>
                <textarea
                  className="adm-textarea"
                  rows={2}
                  required
                  value={form.desc}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, desc: e.target.value }))
                  }
                />
              </div>

              <div className="adm-field">
                <label>Ingredients *</label>
                <textarea
                  className="adm-textarea"
                  rows={2}
                  required
                  value={form.ing}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, ing: e.target.value }))
                  }
                />
              </div>

              <div className="adm-field">
                <label>How to Use *</label>
                <textarea
                  className="adm-textarea"
                  rows={2}
                  required
                  value={form.how}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, how: e.target.value }))
                  }
                />
              </div>

              <div
                className="full"
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                  marginTop: 8,
                }}
              >
                <button
                  type="button"
                  className="adm-btn o"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="adm-btn" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
