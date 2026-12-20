"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { OrderConfirmation } from "@/types";
import { getOrderConfirmation } from "@/lib/api";
import { formatMoney } from "@/lib/format";

export function ConfirmationClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryOrder = searchParams.get("order");
  const queryToken = searchParams.get("token") ?? undefined;
  const [order, setOrder] = useState<OrderConfirmation | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      if (queryOrder) {
        try {
          const res = await getOrderConfirmation(queryOrder, queryToken);
          if (active) {
            setOrder(res.order);
            setChecked(true);
            return;
          }
        } catch {
          // Fall back to localStorage below
        }
      }

      try {
        const raw = localStorage.getItem("myst_last");
        if (raw && active) {
          setOrder(JSON.parse(raw));
        } else if (active) {
          router.replace("/");
        }
      } catch {
        if (active) router.replace("/");
      } finally {
        if (active) setChecked(true);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [queryOrder, queryToken, router]);

  if (!checked || !order) {
    return <div className="w" style={{ minHeight: 360 }} />;
  }

  return (
    <div className="w">
      <div className="dn">
        <div className="tk">✓</div>
        <h1>Thank you</h1>
        <p>
          Your order <b>{order.id}</b> has been placed.
        </p>
        <p>
          Payment:{" "}
          {order.pay === "online" ? "Online payment" : "Cash on Delivery"} ·
          Total: {formatMoney(order.total)}
        </p>
        <p>Confirmation details recorded for {order.email}.</p>
        {order.hasReceipt || order.receiptUrl ? (
          <p style={{ color: "#1f6335", fontSize: 13 }}>
            Payment receipt attached — our team will verify and confirm your order shortly.
          </p>
        ) : null}
        {order.items && order.items.length ? (
          <div
            style={{
              marginTop: 22,
              padding: "16px 20px",
              borderRadius: 14,
              background: "#f5f2ea",
              border: "1px solid var(--line)",
              textAlign: "left",
            }}
          >
            {order.items.map((item, idx) => (
              <div key={`${item.name}-${idx}`} className="r">
                <span>
                  {item.name} ({item.size}) × {item.q}
                </span>
                <span>{formatMoney(item.lineTotal)}</span>
              </div>
            ))}
          </div>
        ) : null}
        <p style={{ marginTop: 30 }}>
          <Link className="btn" href="/shop">
            Continue Shopping
          </Link>
        </p>
      </div>
    </div>
  );
}
