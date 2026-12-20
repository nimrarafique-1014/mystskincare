"use client";

import React, { useEffect, useState } from "react";
import type { AdminDashboardData, StoreSettingsData } from "@/types";
import { useCart } from "@/context/CartContext";
import {
  changeAdminPassword,
  getAdminDashboard,
  getAdminEmailPreview,
  testAdminSmtp,
  updateAdminStoreSettings,
  type EmailPreviewKind,
} from "@/lib/api";
import { AdminShell } from "@/components/admin/AdminShell";

const PREVIEW_TABS: { key: EmailPreviewKind; label: string }[] = [
  { key: "order-customer", label: "Order Confirmation (Customer)" },
  { key: "order-admin", label: "New Order Alert (Admin)" },
  { key: "status-update", label: "Order Status Update" },
  { key: "welcome", label: "Newsletter Welcome" },
];

const STATUS_PREVIEW_LIST = [
  { value: "PENDING", label: "Pending", dot: "#d97706" },
  { value: "CONFIRMED", label: "Confirmed", dot: "#1f6335" },
  { value: "PROCESSING", label: "Preparing", dot: "#364694" },
  { value: "SHIPPED", label: "Shipped", dot: "#12635d" },
  { value: "DELIVERED", label: "Delivered", dot: "#0d5c43" },
  { value: "REJECTED", label: "Rejected", dot: "#9e2525" },
  { value: "CANCELLED", label: "Cancelled", dot: "#9e4419" },
] as const;

export default function AdminSettingsPage() {
  const { refreshCatalog, showToast } = useCart();
  const [info, setInfo] = useState<AdminDashboardData | null>(null);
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

  const [testingSmtp, setTestingSmtp] = useState(false);
  const [smtpResult, setSmtpResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [previewKind, setPreviewKind] = useState<EmailPreviewKind>("order-customer");
  const [previewStatus, setPreviewStatus] = useState<string>("CONFIRMED");
  const [previewVersion, setPreviewVersion] = useState(0);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [previewData, setPreviewData] = useState<{
    subject: string;
    text: string;
    html: string;
  } | null>(null);

  useEffect(() => {
    getAdminDashboard()
      .then((res) => {
        setInfo(res);
        if (res.storeSettings) {
          setStoreForm(res.storeSettings);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setPreviewLoading(true);
    setPreviewError("");
    getAdminEmailPreview(
      previewKind,
      previewKind === "status-update" ? previewStatus : undefined
    )
      .then((res) => {
        if (active) setPreviewData(res);
      })
      .catch((err) => {
        if (active) {
          setPreviewError(
            err instanceof Error ? err.message : "Failed to load email template preview"
          );
        }
      })
      .finally(() => {
        if (active) setPreviewLoading(false);
      });
    return () => {
      active = false;
    };
  }, [previewKind, previewStatus, previewVersion]);

  async function handleStoreSettingsSave(e: React.FormEvent) {
    e.preventDefault();
    setStoreError("");
    setStoreSuccess("");
    setSavingStore(true);
    try {
      const res = await updateAdminStoreSettings(storeForm);
      setStoreForm(res.storeSettings);
      setStoreSuccess(res.message);
      setPreviewVersion((v) => v + 1);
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

  async function handleTestSmtp() {
    setTestingSmtp(true);
    setSmtpResult(null);
    try {
      const res = await testAdminSmtp();
      setSmtpResult(res);
    } catch (err) {
      setSmtpResult({
        ok: false,
        message: err instanceof Error ? err.message : "SMTP test failed",
      });
    } finally {
      setTestingSmtp(false);
    }
  }

  return (
    <AdminShell
      title="Security & Settings"
      subtitle="Manage store details, shipping rules, payment accounts, admin password, and email setup."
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

      <div className="adm-two">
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

        <div style={{ display: "grid", gap: 20 }}>
          <div className="adm-panel" style={{ marginBottom: 0 }}>
            <div className="adm-panel-head">
              <h2>Image Storage (Cloudinary)</h2>
            </div>
            <div className="adm-order-box" style={{ marginBottom: 0 }}>
              <div style={{ marginBottom: 10 }}>
                <span
                  className={
                    info?.cloudinaryEnabled ? "adm-pill ok" : "adm-pill warn"
                  }
                >
                  {info?.cloudinaryEnabled
                    ? "Cloudinary Connected — Live Cloud Uploads"
                    : "Local Storage Fallback Active"}
                </span>
              </div>
              <p style={{ fontSize: 13.5, color: "var(--mut)", lineHeight: 1.6 }}>
                Uploaded product cutouts, studio photos, and category covers are
                stored directly in Cloudinary (`backend/.env`).
              </p>
            </div>
          </div>

          <div className="adm-panel" style={{ marginBottom: 0 }}>
            <div className="adm-panel-head">
              <h2>Email (SMTP) Status</h2>
              <button
                type="button"
                className="adm-btn o sm"
                disabled={testingSmtp}
                onClick={() => void handleTestSmtp()}
              >
                {testingSmtp ? "Testing..." : "Test SMTP"}
              </button>
            </div>
            <div className="adm-order-box" style={{ marginBottom: 0 }}>
              <div style={{ marginBottom: 10 }}>
                <span
                  className={info?.smtpEnabled ? "adm-pill ok" : "adm-pill warn"}
                >
                  {info?.smtpEnabled
                    ? "SMTP Active — Sending Order Emails"
                    : "SMTP Configured — Add User/Pass & Enable"}
                </span>
              </div>

              {smtpResult ? (
                <div
                  className={smtpResult.ok ? "adm-success" : "adm-error"}
                  style={{ marginBottom: 10 }}
                >
                  {smtpResult.message}
                </div>
              ) : null}

              <div className="adm-order-kv" style={{ marginBottom: 10 }}>
                <div>
                  <small>SMTP_HOST</small>
                  {info?.smtpSummary?.host || "Not set"}
                </div>
                <div>
                  <small>SMTP_USER</small>
                  {info?.smtpSummary?.userConfigured ? "Set" : "Needs your email"}
                </div>
                <div>
                  <small>SMTP_PASS</small>
                  {info?.smtpSummary?.passConfigured
                    ? "Set"
                    : "Needs App Password"}
                </div>
                <div>
                  <small>ADMIN_NOTIFY_EMAIL</small>
                  {info?.smtpSummary?.adminNotifyConfigured
                    ? "Set"
                    : "Optional owner alert"}
                </div>
              </div>

              <p style={{ fontSize: 13, color: "var(--mut)", lineHeight: 1.55 }}>
                To activate order, status, and newsletter emails later, fill{" "}
                <code>SMTP_USER</code>, <code>SMTP_PASS</code>,{" "}
                <code>SMTP_FROM</code>, <code>ADMIN_NOTIFY_EMAIL</code>,{" "}
                <code>SITE_URL</code>, and set <code>SMTP_ENABLED=&quot;true&quot;</code> in{" "}
                <code>backend/.env</code>, then restart the backend.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="adm-panel" style={{ marginTop: 22 }}>
        <div className="adm-panel-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>Branded Email Templates Preview</h2>
            <p style={{ fontSize: 13, color: "var(--mut)", marginTop: 4 }}>
              Unified MYST theme with simple logo header, per-status alert capsule colors, aligned order tracking, PKR pricing, and HBL / Easypaisa checkout details.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {PREVIEW_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={previewKind === tab.key ? "adm-btn p sm" : "adm-btn o sm"}
                onClick={() => setPreviewKind(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {previewKind === "status-update" ? (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              marginBottom: 14,
              padding: "10px 14px",
              background: "#faf8f4",
              border: "1px solid var(--line)",
              borderRadius: 12,
            }}
          >
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "var(--mut)",
              }}
            >
              Order Alert Status:
            </span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {STATUS_PREVIEW_LIST.map((st) => (
                <button
                  key={st.value}
                  type="button"
                  className={previewStatus === st.value ? "adm-btn p sm" : "adm-btn o sm"}
                  onClick={() => setPreviewStatus(st.value)}
                  style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "999px",
                      backgroundColor: st.dot,
                      display: "inline-block",
                    }}
                  />
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {previewError ? <div className="adm-error">{previewError}</div> : null}

        {previewData ? (
          <div style={{ display: "grid", gap: 12 }}>
            <div
              style={{
                padding: "10px 14px",
                background: "#faf8f4",
                border: "1px solid var(--line)",
                borderRadius: 10,
                fontSize: 13.5,
              }}
            >
              <strong style={{ marginRight: 8, color: "var(--mut)", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Subject:
              </strong>
              <span>{previewData.subject}</span>
            </div>

            <iframe
              title={`Email preview: ${previewKind}`}
              srcDoc={previewData.html}
              sandbox=""
              style={{
                width: "100%",
                height: 640,
                border: "1px solid var(--line)",
                borderRadius: 14,
                background: "#faf8f4",
                opacity: previewLoading ? 0.65 : 1,
                transition: "opacity 0.2s ease",
              }}
            />
          </div>
        ) : (
          <p style={{ fontSize: 13.5, color: "var(--mut)" }}>
            {previewLoading ? "Loading template preview..." : "No preview loaded."}
          </p>
        )}
      </div>
    </AdminShell>
  );
}
