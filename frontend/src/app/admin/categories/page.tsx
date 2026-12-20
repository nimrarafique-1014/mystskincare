"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { Category } from "@/types";
import { useCart } from "@/context/CartContext";
import {
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategories,
  updateAdminCategory,
  uploadAdminImage,
} from "@/lib/api";
import { AdminShell } from "@/components/admin/AdminShell";

function slugifyClient(val: string) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function AdminCategoriesPage() {
  const { refreshCatalog, showToast } = useCart();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [bl, setBl] = useState("");
  const [image, setImage] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminCategories();
      setCategories(res.categories);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load categories"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  function openCreate() {
    setEditingId(null);
    setName("");
    setSlug("");
    setBl("");
    setImage("");
    setSortOrder(String(categories.length + 1));
    setIsActive(true);
    setFormError("");
    setModalOpen(true);
  }

  function openEdit(c: Category) {
    setEditingId(c.id);
    setName(c.name);
    setSlug(c.id);
    setBl(c.bl);
    setImage(c.image ?? "");
    setSortOrder(String(c.sortOrder ?? 0));
    setIsActive(c.isActive !== false);
    setFormError("");
    setModalOpen(true);
  }

  async function handleUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setFormError("");
    try {
      const { url } = await uploadAdminImage(file);
      setImage(url);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setFormError("");

    const payload = {
      id: slug.trim() || slugifyClient(name),
      name: name.trim(),
      bl: bl.trim(),
      image: image.trim() || undefined,
      sortOrder: Number(sortOrder || "0"),
      isActive,
    };

    try {
      if (editingId) {
        await updateAdminCategory(editingId, payload);
        showToast("Category updated & synced with store");
      } else {
        await createAdminCategory(payload);
        showToast("Category created & synced with store");
      }
      setModalOpen(false);
      await loadCategories();
      await refreshCatalog();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save category"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(c: Category) {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    try {
      await deleteAdminCategory(c.id);
      await loadCategories();
      await refreshCatalog();
      showToast(`Deleted "${c.name}"`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete category"
      );
    }
  }

  return (
    <AdminShell
      title="Categories"
      subtitle="Manage storefront collections, order, visibility, and cover images."
      actions={
        <button type="button" className="adm-btn" onClick={openCreate}>
          + Add Category
        </button>
      }
    >
      {error ? <div className="adm-error">{error}</div> : null}

      <div className="adm-panel">
        {loading ? (
          <p style={{ color: "var(--mut)" }}>Loading categories...</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Products</th>
                  <th>Order</th>
                  <th>Visibility</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="adm-prod-cell">
                        <div className="adm-thumb">
                          <img
                            src={c.image ?? "/images/monogram.png"}
                            alt={c.name}
                          />
                        </div>
                        <div>
                          <b>{c.name}</b>
                          <small>/{c.id}</small>
                        </div>
                      </div>
                    </td>
                    <td style={{ color: "var(--mut)" }}>{c.bl}</td>
                    <td>
                      <b>{c.productCount ?? 0}</b>
                    </td>
                    <td>{c.sortOrder ?? 0}</td>
                    <td>
                      <span
                        className={
                          c.isActive !== false ? "adm-pill ok" : "adm-pill mut"
                        }
                      >
                        {c.isActive !== false ? "Visible" : "Hidden"}
                      </span>
                    </td>
                    <td>
                      <div className="adm-actions">
                        <button
                          type="button"
                          className="adm-btn o sm"
                          onClick={() => openEdit(c)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="adm-btn danger sm"
                          onClick={() => void handleDelete(c)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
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
              <h3>{editingId ? `Edit ${name}` : "Add New Category"}</h3>
              <button
                type="button"
                className="adm-modal-x"
                onClick={() => !saving && setModalOpen(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {formError ? <div className="adm-error">{formError}</div> : null}

            <form onSubmit={handleSave} className="adm-form-grid">
              <div className="adm-field">
                <label>Category Name *</label>
                <input
                  className="adm-input"
                  required
                  value={name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setName(val);
                    if (!editingId) setSlug(slugifyClient(val));
                  }}
                />
              </div>

              <div className="adm-field">
                <label>Slug *</label>
                <input
                  className="adm-input"
                  required
                  disabled={Boolean(editingId)}
                  value={slug}
                  onChange={(e) => setSlug(slugifyClient(e.target.value))}
                />
              </div>

              <div className="adm-field full">
                <label>Description *</label>
                <input
                  className="adm-input"
                  required
                  value={bl}
                  onChange={(e) => setBl(e.target.value)}
                  placeholder="Cleansers, serums and moisturizers"
                />
              </div>

              <div className="adm-field">
                <label>Cover Image URL or Upload</label>
                <div className="adm-img-row">
                  <input
                    className="adm-input"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    placeholder="/images/face.jpg"
                  />
                  <label className="adm-btn o sm adm-upload-btn">
                    {uploading ? "..." : "Upload"}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      onChange={(e) => void handleUpload(e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>

              <div className="adm-field">
                <label>Display Sort Order</label>
                <input
                  className="adm-input"
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                />
              </div>

              <div className="adm-field full">
                <div className="adm-checks">
                  <label className="adm-check">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                    />
                    <span>Active &amp; visible on live website</span>
                  </label>
                </div>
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
                  {saving ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
