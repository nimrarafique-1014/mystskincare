"use client";

import React, { useEffect, useState } from "react";
import type { StoreSettingsData } from "@/types";
import { useCart } from "@/context/CartContext";
import {
  changeAdminPassword,
  getAdminDashboard,
  updateAdminStoreSettings,
} from "@/lib/api";
import { AdminShell } from "@/components/admin/AdminShell";

export default function AdminSettingsPage() {
  const { refreshCatalog, showToast } = useCart();
  const [storeForm, setStoreForm] = useState<StoreSettingsData>({
    storeName: "MYST Skin Care",
    currency: "PKR ",
    freeShippingThreshold: 3500,
    shippingFee: 250,
    announcementText:
      "Free shipping on orders over PKR 3,500 · Natural care for everyday skin",
    bankName: "",
    bankTitle: "",
    bankIban: "",
    easypaisaTitle: "",
    easypaisaNumber: "",
  });
  const [savingStore, setSavingStore] = useState(false);
  const [storeError, setStoreError] = useState("");
  const [storeSuccess, setStoreSuccess] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getAdminDashboard()
      .then((res) => {
        if (res.storeSettings) {
          setStoreForm(res.storeSettings);
        }
      })
      .catch(() => {});
  }, []);

  async function handleStoreSettingsSave(e: React.FormEvent) {
    e.preventDefault();
    setStoreError("");
    setStoreSuccess("");
    setSavingStore(true);
    try {
      const res = await updateAdminStoreSettings(storeForm);
      setStoreForm(res.storeSettings);
      setStoreSuccess(res.message);
      await refreshCatalog();
      showToast("Store settings saved");
    } catch (err) {
      setStoreError(
        err instanceof Error ? err.message : "Failed to save store settings"
      );
    } finally {
      setSavingStore(false);
    }
  }

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 10) {
      setError("New password must be at least 10 characters long");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match");
      return;
    }

    setSaving(true);
    try {
      const res = await changeAdminPassword(currentPassword, newPassword);
      setSuccess(res.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update password"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      title="Security & Settings"
      subtitle="Manage store details, shipping rules, payment accounts, and admin password."
    >
      <div className="adm-panel" style={{ marginBottom: 22 }}>
        <div className="adm-panel-head">
          <div>
            <h2>Storefront, Shipping &amp; Payment Accounts</h2>
            <p style={{ fontSize: 13, color: "var(--mut)", marginTop: 4 }}>
              Saved directly to Neon PostgreSQL and reflected immediately on Announcement Bar, Checkout, and Order Confirmation emails.
            </p>
          </div>
        </div>

        {storeError ? <div className="adm-error">{storeError}</div> : null}
        {storeSuccess ? <div className="adm-success">{storeSuccess}</div> : null}

        <form onSubmit={handleStoreSettingsSave} className="adm-form-grid">
          <div className="adm-field">
            <label htmlFor="st-name">Store Name</label>
            <input
              id="st-name"
              className="adm-input"
              required
              value={storeForm.storeName}
              onChange={(e) =>
                setStoreForm((prev) => ({ ...prev, storeName: e.target.value }))
              }
            />
          </div>

          <div className="adm-field">
            <label htmlFor="st-cur">Currency Prefix</label>
            <input
              id="st-cur"
              className="adm-input"
              required
              value={storeForm.currency}
              onChange={(e) =>
                setStoreForm((prev) => ({ ...prev, currency: e.target.value }))
              }
            />
          </div>

          <div className="adm-field">
            <label htmlFor="st-ship">Standard Shipping Fee</label>
            <input
              id="st-ship"
              className="adm-input"
              type="number"
              min="0"
              step="1"
              required
              value={storeForm.shippingFee}
              onChange={(e) =>
                setStoreForm((prev) => ({
                  ...prev,
                  shippingFee: Number(e.target.value),
                }))
              }
            />
          </div>

          <div className="adm-field">
            <label htmlFor="st-free">Free Shipping Threshold</label>
            <input
              id="st-free"
              className="adm-input"
              type="number"
              min="0"
              step="1"
              required
              value={storeForm.freeShippingThreshold}
              onChange={(e) =>
                setStoreForm((prev) => ({
                  ...prev,
                  freeShippingThreshold: Number(e.target.value),
                }))
              }
            />
          </div>

          <div className="adm-field full">
            <label htmlFor="st-ann">Announcement Bar Text</label>
            <input
              id="st-ann"
              className="adm-input"
              required
              value={storeForm.announcementText}
              onChange={(e) =>
                setStoreForm((prev) => ({
                  ...prev,
                  announcementText: e.target.value,
                }))
              }
            />
          </div>

          <div className="adm-field">
            <label htmlFor="st-bank">Bank Name (Receiving Account)</label>
            <input
              id="st-bank"
              className="adm-input"
              placeholder="e.g. HBL"
              value={storeForm.bankName}
              onChange={(e) =>
                setStoreForm((prev) => ({ ...prev, bankName: e.target.value }))
              }
            />
          </div>

          <div className="adm-field">
            <label htmlFor="st-btitle">Bank Account Title</label>
            <input
              id="st-btitle"
              className="adm-input"
              placeholder="Account holder name"
              value={storeForm.bankTitle}
              onChange={(e) =>
                setStoreForm((prev) => ({ ...prev, bankTitle: e.target.value }))
              }
            />
          </div>

          <div className="adm-field full">
            <label htmlFor="st-iban">Bank IBAN / Account Number</label>
            <input
              id="st-iban"
              className="adm-input"
              placeholder="e.g. PK20HABB0024567000609203"
              value={storeForm.bankIban}
              onChange={(e) =>
                setStoreForm((prev) => ({ ...prev, bankIban: e.target.value }))
              }
            />
          </div>

          <div className="adm-field">
            <label htmlFor="st-etitle">Easypaisa Account Title</label>
            <input
              id="st-etitle"
              className="adm-input"
              placeholder="Account holder name"
              value={storeForm.easypaisaTitle}
              onChange={(e) =>
                setStoreForm((prev) => ({
                  ...prev,
                  easypaisaTitle: e.target.value,
                }))
              }
            />
          </div>

          <div className="adm-field">
            <label htmlFor="st-enum">Easypaisa Mobile Number</label>
            <input
              id="st-enum"
              className="adm-input"
              placeholder="e.g. 03430556362"
              value={storeForm.easypaisaNumber}
              onChange={(e) =>
                setStoreForm((prev) => ({
                  ...prev,
                  easypaisaNumber: e.target.value,
                }))
              }
            />
          </div>

          <div className="adm-field full">
            <button type="submit" className="adm-btn" disabled={savingStore}>
              {savingStore ? "Saving..." : "Save Store Settings"}
            </button>
          </div>
        </form>
      </div>

      <div className="adm-panel">
        <div className="adm-panel-head">
          <h2>Change Admin Password</h2>
        </div>

        {error ? <div className="adm-error">{error}</div> : null}
        {success ? <div className="adm-success">{success}</div> : null}

        <form onSubmit={handlePasswordUpdate} className="adm-form-grid">
          <div className="adm-field full">
            <label>Current Password</label>
            <input
              className="adm-input"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="adm-field">
            <label>New Password (min 10 chars)</label>
            <input
              className="adm-input"
              type="password"
              required
              minLength={10}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div className="adm-field">
            <label>Confirm New Password</label>
            <input
              className="adm-input"
              type="password"
              required
              minLength={10}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <div className="full" style={{ marginTop: 6 }}>
            <button type="submit" className="adm-btn" disabled={saving}>
              {saving ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </AdminShell>
  );
}
