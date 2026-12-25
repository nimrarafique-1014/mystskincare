"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { OrderConfirmation, OrderStatus } from "@/types";
import { useCart } from "@/context/CartContext";
import {
  downloadAdminOrdersExcel,
  getAdminOrders,
  updateAdminOrderStatus,
  type AdminOrderFilterParams,
} from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { AdminShell } from "@/components/admin/AdminShell";

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function buildFilterParams(args: {
  statusFilter: string;
  payFilter: string;
  paidFilter: string;
  cityFilter: string;
  fromDate: string;
  toDate: string;
  search: string;
}): AdminOrderFilterParams {
  const fromIso = args.fromDate
    ? new Date(`${args.fromDate}T00:00:00`).toISOString()
    : "";
  const toIso = args.toDate
    ? new Date(`${args.toDate}T23:59:59.999`).toISOString()
    : "";
  return {
    status: args.statusFilter,
    pay: args.payFilter,
    paid: args.paidFilter,
    city: args.cityFilter,
    from: args.fromDate,
    to: args.toDate,
    fromIso,
    toIso,
    q: args.search.trim(),
  };
}

const STATUS_OPTIONS: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "REJECTED",
  "CANCELLED",
];

function statusPillClass(status?: string) {
  switch (status) {
    case "DELIVERED":
    case "CONFIRMED":
      return "adm-pill ok";
    case "PROCESSING":
    case "SHIPPED":
      return "adm-pill warn";
    case "REJECTED":
    case "CANCELLED":
      return "adm-pill bad";
    default:
      return "adm-pill mut";
  }
}

export default function AdminOrdersPage() {
  const { showToast } = useCart();
  const [orders, setOrders] = useState<OrderConfirmation[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [selected, setSelected] = useState<OrderConfirmation | null>(null);
  const [receiptExpanded, setReceiptExpanded] = useState(false);

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [payFilter, setPayFilter] = useState("ALL");
  const [paidFilter, setPaidFilter] = useState("ALL");
  const [cityFilter, setCityFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const filterParams = useMemo(
    () =>
      buildFilterParams({
        statusFilter,
        payFilter,
        paidFilter,
        cityFilter,
        fromDate,
        toDate,
        search: debouncedSearch,
      }),
    [
      statusFilter,
      payFilter,
      paidFilter,
      cityFilter,
      fromDate,
      toDate,
      debouncedSearch,
    ]
  );

  const pageSize = 50;
  const totalPages = Math.max(1, Math.ceil(orders.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleOrders = useMemo(
    () => orders.slice((safePage - 1) * pageSize, safePage * pageSize),
    [orders, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [filterParams]);

  const hasActiveFilters = Boolean(
    statusFilter !== "ALL" ||
      payFilter !== "ALL" ||
      paidFilter !== "ALL" ||
      cityFilter !== "ALL" ||
      fromDate ||
      toDate ||
      search.trim()
  );

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminOrders(filterParams);
      setOrders(res.orders);
      setCities(res.cities ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [filterParams]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  function applyDatePreset(preset: "today" | "7d" | "month" | "all") {
    const now = new Date();
    if (preset === "all") {
      setFromDate("");
      setToDate("");
      return;
    }
    const todayStr = toLocalDateStr(now);
    if (preset === "today") {
      setFromDate(todayStr);
      setToDate(todayStr);
      return;
    }
    if (preset === "7d") {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      setFromDate(toLocalDateStr(start));
      setToDate(todayStr);
      return;
    }
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    setFromDate(toLocalDateStr(monthStart));
    setToDate(todayStr);
  }

  function resetAllFilters() {
    setStatusFilter("ALL");
    setPayFilter("ALL");
    setPaidFilter("ALL");
    setCityFilter("ALL");
    setFromDate("");
    setToDate("");
    setSearch("");
  }

  async function handleExportExcel() {
    if (exporting || !orders.length) return;
    setExporting(true);
    setError("");
    try {
      const filename = await downloadAdminOrdersExcel(filterParams);
      showToast(`Exported ${orders.length} order(s) to ${filename}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to download Excel sheet"
      );
    } finally {
      setExporting(false);
    }
  }

  async function handleStatusChange(
    orderId: string,
    newStatus: OrderStatus
  ) {
    setUpdatingStatus(true);
    try {
      const res = await updateAdminOrderStatus(orderId, newStatus);
      await loadOrders();
      setSelected(res.order);
      showToast(`Order ${res.order.id} marked as ${newStatus}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update order status"
      );
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <AdminShell
      title="Customer Orders"
      actions={
        <button
          type="button"
          className="adm-btn"
          disabled={loading || exporting || !orders.length}
          onClick={() => void handleExportExcel()}
        >
          {exporting ? "Exporting..." : `Download Excel (${orders.length})`}
        </button>
      }
    >
      {error ? <div className="adm-error">{error}</div> : null}

      <div className="adm-panel">
        <div className="adm-order-filters">
          <input
            className="adm-input"
            type="search"
            placeholder="Search order #, name, email, phone, city, or TID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="adm-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter orders by status"
          >
            <option value="ALL">All Statuses</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <select
            className="adm-select"
            value={payFilter}
            onChange={(e) => setPayFilter(e.target.value)}
            aria-label="Filter orders by payment method"
          >
            <option value="ALL">All Payment Methods</option>
            <option value="cod">Cash on Delivery (COD)</option>
            <option value="online">Online Transfer (Receipt)</option>
          </select>
          <select
            className="adm-select"
            value={paidFilter}
            onChange={(e) => setPaidFilter(e.target.value)}
            aria-label="Filter orders by paid status"
          >
            <option value="ALL">All Paid / Unpaid</option>
            <option value="paid">Paid Orders</option>
            <option value="unpaid">Unpaid Orders</option>
          </select>
          <select
            className="adm-select"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="Filter orders by city"
          >
            <option value="ALL">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="adm-order-dates">
          <div className="adm-date-pair">
            <label className="adm-date-field">
              <span>From Date</span>
              <input
                type="date"
                className="adm-input"
                value={fromDate}
                max={toDate || undefined}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </label>
            <label className="adm-date-field">
              <span>To Date</span>
              <input
                type="date"
                className="adm-input"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => setToDate(e.target.value)}
              />
            </label>
          </div>

          <div className="adm-presets">
            <button
              type="button"
              className="adm-btn o sm"
              onClick={() => applyDatePreset("today")}
            >
              Today
            </button>
            <button
              type="button"
              className="adm-btn o sm"
              onClick={() => applyDatePreset("7d")}
            >
              Last 7 Days
            </button>
            <button
              type="button"
              className="adm-btn o sm"
              onClick={() => applyDatePreset("month")}
            >
              This Month
            </button>
            {fromDate || toDate ? (
              <button
                type="button"
                className="adm-btn o sm"
                onClick={() => applyDatePreset("all")}
              >
                All Dates
              </button>
            ) : null}
            {hasActiveFilters ? (
              <button
                type="button"
                className="adm-btn danger sm"
                onClick={resetAllFilters}
              >
                Reset Filters
              </button>
            ) : null}
          </div>
        </div>

        {loading ? (
          <p style={{ color: "var(--mut)" }}>Loading orders...</p>
        ) : !orders.length ? (
          <p style={{ color: "var(--mut)" }}>
            No orders found for the current filter.
          </p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Payment</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <b>{o.id}</b>
                    </td>
                    <td style={{ color: "var(--mut)", whiteSpace: "nowrap" }}>
                      {o.createdAt
                        ? new Date(o.createdAt).toLocaleDateString()
                        : "—"}
                    </td>
                    <td>
                      <div>{o.name}</div>
                      <small style={{ color: "var(--mut)" }}>
                        {o.email} · {o.phone}
                      </small>
                    </td>
                    <td>{o.items?.reduce((s, i) => s + i.q, 0) ?? 0} pcs</td>
                    <td style={{ fontSize: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <span style={{ textTransform: "uppercase", fontWeight: 500 }}>
                          {o.pay === "online" ? "Online" : "COD"}
                        </span>
                        <span
                          className={o.isPaid ? "adm-pill ok" : "adm-pill warn"}
                          style={{ cursor: "default", padding: "2px 8px", fontSize: 10 }}
                        >
                          {o.isPaid ? "Paid" : "Unpaid"}
                        </span>
                      </div>
                      {o.receiptUrl ? (
                        <small
                          style={{
                            color: "#1f6335",
                            fontWeight: 600,
                            display: "block",
                            marginTop: 2,
                          }}
                        >
                          Receipt attached
                        </small>
                      ) : null}
                    </td>
                    <td>
                      <b>{formatMoney(o.total)}</b>
                    </td>
                    <td>
                      <span className={statusPillClass(o.status)}>
                        {o.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="adm-btn o sm"
                        onClick={() => {
                          setReceiptExpanded(false);
                          setSelected(o);
                        }}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {orders.length > pageSize ? (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingTop: 14,
                  borderTop: "1px solid var(--line)",
                  marginTop: 8,
                  fontSize: 13,
                  color: "var(--mut)",
                }}
              >
                <span>
                  Page {safePage} of {totalPages}
                </span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="adm-btn o sm"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="adm-btn o sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {selected ? (
        <div
          className="adm-modal-ov"
          onClick={() => {
            setReceiptExpanded(false);
            setSelected(null);
          }}
        >
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-head">
              <div>
                <h3>Order {selected.id}</h3>
                <small style={{ color: "var(--mut)" }}>
                  Placed{" "}
                  {selected.createdAt
                    ? new Date(selected.createdAt).toLocaleString()
                    : ""}
                </small>
              </div>
              <button
                type="button"
                className="adm-modal-x"
                onClick={() => {
                  setReceiptExpanded(false);
                  setSelected(null);
                }}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div style={{ paddingBottom: 18, borderBottom: "1px solid var(--line)" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <small
                    style={{
                      display: "block",
                      fontSize: 11,
                      letterSpacing: ".14em",
                      textTransform: "uppercase",
                      color: "var(--mut)",
                    }}
                  >
                    Fulfillment Status
                  </small>
                  <span
                    className={statusPillClass(selected.status)}
                    style={{ marginTop: 4 }}
                  >
                    {selected.status}
                  </span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                  {selected.status !== "CONFIRMED" ? (
                    <button
                      type="button"
                      className="adm-btn sm"
                      disabled={updatingStatus}
                      onClick={() => void handleStatusChange(selected.id, "CONFIRMED")}
                    >
                      Accept &amp; Confirm
                    </button>
                  ) : null}
                  {selected.status !== "REJECTED" && selected.status !== "DELIVERED" ? (
                    <button
                      type="button"
                      className="adm-btn danger sm"
                      disabled={updatingStatus}
                      onClick={() => void handleStatusChange(selected.id, "REJECTED")}
                    >
                      Reject Order
                    </button>
                  ) : null}
                  <select
                    className="adm-select"
                    style={{ width: 170 }}
                    value={selected.status ?? "PENDING"}
                    disabled={updatingStatus}
                    aria-label="Order fulfillment status"
                    onChange={(e) =>
                      void handleStatusChange(
                        selected.id,
                        e.target.value as OrderStatus
                      )
                    }
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {selected.pay === "online" || selected.receiptUrl ? (
              <div style={{ padding: "18px 0", borderBottom: "1px solid var(--line)" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10,
                    marginBottom: 14,
                  }}
                >
                  <h4 style={{ margin: 0, fontSize: 16 }}>Payment Receipt</h4>
                  {selected.receiptUrl ? (
                    <button
                      type="button"
                      className="adm-btn o sm"
                      onClick={() => setReceiptExpanded((prev) => !prev)}
                    >
                      {receiptExpanded ? "Minimize Receipt" : "View Full Receipt"}
                    </button>
                  ) : null}
                </div>

                {receiptExpanded && selected.receiptUrl ? (
                  <div style={{ marginBottom: 16, textAlign: "center" }}>
                    {selected.receiptUrl.toLowerCase().endsWith(".pdf") ? (
                      <iframe
                        title={`Receipt PDF for ${selected.id}`}
                        src={selected.receiptUrl}
                        style={{
                          width: "100%",
                          maxWidth: 420,
                          height: 520,
                          border: "1px solid var(--line)",
                          borderRadius: 10,
                          background: "#fff",
                        }}
                      />
                    ) : (
                      <img
                        src={selected.receiptUrl}
                        alt={`Full payment receipt for ${selected.id}`}
                        onClick={() => setReceiptExpanded(false)}
                        title="Click to minimize receipt"
                        style={{
                          width: 280,
                          height: 410,
                          maxWidth: "100%",
                          objectFit: "contain",
                          borderRadius: 10,
                          border: "1px solid var(--line)",
                          background: "#fff",
                          display: "block",
                          margin: "0 auto",
                          cursor: "zoom-out",
                        }}
                      />
                    )}
                  </div>
                ) : null}

                <div
                  style={{
                    display: "flex",
                    gap: 18,
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                  }}
                >
                  {selected.receiptUrl && !receiptExpanded ? (
                    selected.receiptUrl.toLowerCase().endsWith(".pdf") ? (
                      <button
                        type="button"
                        onClick={() => setReceiptExpanded(true)}
                        style={{
                          width: 104,
                          height: 152,
                          borderRadius: 8,
                          border: "1px solid var(--line)",
                          background: "#fff",
                          display: "grid",
                          placeItems: "center",
                          fontSize: 12,
                          fontWeight: 600,
                          color: "var(--olive)",
                          cursor: "pointer",
                          flexShrink: 0,
                        }}
                      >
                        PDF Receipt
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReceiptExpanded(true)}
                        title="Click to view full receipt"
                        style={{
                          padding: 4,
                          width: 104,
                          height: 152,
                          borderRadius: 8,
                          border: "1px solid var(--line)",
                          background: "#fff",
                          cursor: "zoom-in",
                          flexShrink: 0,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <img
                          src={selected.receiptUrl}
                          alt={`Payment receipt thumbnail for ${selected.id}`}
                          style={{
                            maxWidth: "100%",
                            maxHeight: "100%",
                            objectFit: "contain",
                            borderRadius: 4,
                          }}
                        />
                      </button>
                    )
                  ) : null}

                  <div className="adm-order-kv" style={{ flex: 1, minWidth: 220 }}>
                    <div>
                      <small>Bank</small>
                      {selected.senderBank || "—"}
                    </div>
                    <div>
                      <small>Title</small>
                      {selected.senderTitle || "—"}
                    </div>
                    <div>
                      <small>Account Number</small>
                      {selected.senderAccount || "—"}
                    </div>
                    <div>
                      <small>Transaction ID</small>
                      <b>{selected.transactionId || "—"}</b>
                    </div>
                    {!selected.receiptUrl ? (
                      <div style={{ gridColumn: "1/-1", color: "var(--mut)" }}>
                        No receipt file attached.
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            <div style={{ padding: "18px 0", borderBottom: "1px solid var(--line)" }}>
              <h4 style={{ margin: "0 0 10px", fontSize: 16 }}>
                Customer &amp; Shipping Information
              </h4>
              <div className="adm-order-kv">
                <div>
                  <small>Customer Name</small>
                  {selected.name}
                </div>
                <div>
                  <small>Email</small>
                  {selected.email}
                </div>
                <div>
                  <small>Phone</small>
                  {selected.phone || "—"}
                </div>
                <div>
                  <small>Payment Method &amp; Status</small>
                  {selected.pay === "online"
                    ? "Online Payment"
                    : "Cash on Delivery"}{" "}
                  ·{" "}
                  <strong style={{ color: selected.isPaid ? "#1f5e34" : "#8f5613" }}>
                    {selected.isPaid ? "Paid" : "Unpaid"}
                  </strong>
                </div>
                <div style={{ gridColumn: "1/-1" }}>
                  <small>Delivery Address</small>
                  {selected.address}, {selected.city}{" "}
                  {selected.zip ? `(${selected.zip})` : ""}
                </div>
                {selected.notes ? (
                  <div style={{ gridColumn: "1/-1" }}>
                    <small>Order Notes</small>
                    {selected.notes}
                  </div>
                ) : null}
              </div>
            </div>

            <div style={{ paddingTop: 18 }}>
              <h4 style={{ margin: "0 0 10px", fontSize: 16 }}>Ordered Products</h4>
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Size</th>
                      <th>Unit Price</th>
                      <th>Qty</th>
                      <th>Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selected.items ?? []).map((item, idx) => (
                      <tr key={`${item.name}-${idx}`}>
                        <td>
                          <b>{item.name}</b>
                        </td>
                        <td>{item.size}</td>
                        <td>{formatMoney(item.unitPrice)}</td>
                        <td>{item.q}</td>
                        <td>
                          <b>{formatMoney(item.lineTotal)}</b>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div
                style={{
                  borderTop: "1px solid var(--line)",
                  marginTop: 12,
                  paddingTop: 12,
                  display: "grid",
                  gap: 6,
                  maxWidth: 280,
                  marginLeft: "auto",
                  fontSize: 14,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Subtotal</span>
                  <span>{formatMoney(selected.subtotal ?? selected.total)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Shipping</span>
                  <span>
                    {selected.shipping
                      ? formatMoney(selected.shipping)
                      : "Free"}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontWeight: 600,
                    fontSize: 16,
                    borderTop: "1px solid var(--line)",
                    paddingTop: 8,
                  }}
                >
                  <span>Total</span>
                  <span>{formatMoney(selected.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
