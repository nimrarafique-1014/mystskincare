"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { AdminDashboardData } from "@/types";
import { getAdminDashboard } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { AdminShell } from "@/components/admin/AdminShell";

function statusPillClass(status?: string) {
  switch (status) {
    case "DELIVERED":
    case "CONFIRMED":
      return "adm-pill ok";
    case "PROCESSING":
    case "SHIPPED":
      return "adm-pill warn";
    case "CANCELLED":
      return "adm-pill bad";
    default:
      return "adm-pill mut";
  }
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getAdminDashboard()
      .then(setData)
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : "Failed to load dashboard"
        )
      );
  }, []);

  return (
    <AdminShell
      title="Store Overview"
      subtitle="Live synchronization across products, categories, stock, orders, and subscribers."
      actions={
        <>
          <Link href="/admin/products" className="adm-btn">
            + Manage Products
          </Link>
          <Link href="/admin/orders" className="adm-btn o">
            View Orders
          </Link>
        </>
      }
    >
      {error ? <div className="adm-error">{error}</div> : null}

      {!data ? (
        <div className="adm-panel">Loading store metrics...</div>
      ) : (
        <>
          <div className="adm-cards">
            <div className="adm-stat">
              <span>Total Revenue</span>
              <b>{formatMoney(data.stats.totalRevenue)}</b>
              <small>
                {data.stats.totalOrders} total orders ({data.stats.pendingOrders}{" "}
                pending)
              </small>
            </div>
            <div className="adm-stat">
              <span>Products</span>
              <b>{data.stats.totalProducts}</b>
              <small>
                {data.stats.inStockCount} in stock ·{" "}
                {data.stats.outOfStockCount} out of stock
              </small>
            </div>
            <div className="adm-stat">
              <span>Categories</span>
              <b>{data.stats.totalCategories}</b>
              <small>{data.stats.featuredCount} featured bestsellers</small>
            </div>
            <div className="adm-stat">
              <span>Subscribers</span>
              <b>{data.stats.totalSubscribers}</b>
              <small>
                Order emails:{" "}
                {data.smtpEnabled ? "Active (SMTP)" : "Inactive (Deferred)"}
              </small>
            </div>
          </div>

          <div className="adm-two">
            <div className="adm-panel">
              <div className="adm-panel-head">
                <h2>Recent Orders</h2>
                <Link href="/admin/orders" className="adm-btn o sm">
                  All Orders →
                </Link>
              </div>

              {!data.recentOrders.length ? (
                <p style={{ color: "var(--mut)", fontSize: 14 }}>
                  No customer orders placed yet. Orders from Checkout will
                  appear here automatically with full item details.
                </p>
              ) : (
                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead>
                      <tr>
                        <th>Order #</th>
                        <th>Customer</th>
                        <th>Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentOrders.map((o) => (
                        <tr key={o.id}>
                          <td>
                            <Link
                              href="/admin/orders"
                              style={{ fontWeight: 600, color: "var(--olive)" }}
                            >
                              {o.id}
                            </Link>
                          </td>
                          <td>
                            <div>{o.name}</div>
                            <small style={{ color: "var(--mut)" }}>
                              {o.items?.length ?? 0} item(s)
                            </small>
                          </td>
                          <td>{formatMoney(o.total)}</td>
                          <td>
                            <span className={statusPillClass(o.status)}>
                              {o.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="adm-panel">
              <div className="adm-panel-head">
                <h2>Catalog Alerts</h2>
                <Link href="/admin/categories" className="adm-btn o sm">
                  Categories
                </Link>
              </div>

              {data.outOfStockProducts.length ? (
                <div style={{ display: "grid", gap: 10 }}>
                  {data.outOfStockProducts.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 12px",
                        borderRadius: 12,
                        background: "#fbecea",
                        border: "1px solid #efc7c1",
                      }}
                    >
                      <div>
                        <b style={{ fontSize: 14 }}>{p.name}</b>
                        <small style={{ display: "block", color: "#8e2a1e" }}>
                          Out of stock
                        </small>
                      </div>
                      <Link href="/admin/products" className="adm-btn o sm">
                        Restock
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="adm-success" style={{ marginBottom: 14 }}>
                  All listed products are currently in stock.
                </div>
              )}

              <div className="adm-order-box" style={{ marginTop: 14, marginBottom: 0 }}>
                <h4>Storefront Rules</h4>
                <div className="adm-order-kv">
                  <div>
                    <small>Free Shipping Over</small>
                    {formatMoney(data.storeConfig.freeShippingThreshold)}
                  </div>
                  <div>
                    <small>Standard Shipping</small>
                    {formatMoney(data.storeConfig.shippingFee)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </AdminShell>
  );
}
