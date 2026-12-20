"use client";

import { useCallback, useEffect, useState } from "react";
import type { SubscriberItem } from "@/types";
import { useCart } from "@/context/CartContext";
import { deleteAdminSubscriber, getAdminSubscribers } from "@/lib/api";
import { AdminShell } from "@/components/admin/AdminShell";

export default function AdminSubscribersPage() {
  const { showToast } = useCart();
  const [subscribers, setSubscribers] = useState<SubscriberItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSubscribers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminSubscribers(search);
      setSubscribers(res.subscribers);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load subscribers"
      );
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void loadSubscribers();
  }, [loadSubscribers]);

  function exportCsv() {
    const csv = [
      "Email,Source,Subscribed At",
      ...subscribers.map(
        (s) => `"${s.email}","${s.source}","${s.createdAt}"`
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "myst-subscribers.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleDelete(s: SubscriberItem) {
    if (!window.confirm(`Remove "${s.email}" from newsletter list?`)) return;
    try {
      await deleteAdminSubscriber(s.id);
      await loadSubscribers();
      showToast("Subscriber removed");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete subscriber"
      );
    }
  }

  return (
    <AdminShell
      title="Newsletter Subscribers"
      subtitle="All emails collected from the storefront footer subscription form."
      actions={
        <button
          type="button"
          className="adm-btn o"
          onClick={exportCsv}
          disabled={!subscribers.length}
        >
          Export CSV
        </button>
      }
    >
      {error ? <div className="adm-error">{error}</div> : null}

      <div className="adm-panel">
        <div
          className="adm-filters"
          style={{ gridTemplateColumns: "1fr" }}
        >
          <input
            className="adm-input"
            type="search"
            placeholder="Search subscriber email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <p style={{ color: "var(--mut)" }}>Loading subscribers...</p>
        ) : !subscribers.length ? (
          <p style={{ color: "var(--mut)" }}>No subscribers yet.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Source</th>
                  <th>Subscribed On</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <b>{s.email}</b>
                    </td>
                    <td>{s.source}</td>
                    <td style={{ color: "var(--mut)" }}>
                      {new Date(s.createdAt).toLocaleString()}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="adm-btn danger sm"
                        onClick={() => void handleDelete(s)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
