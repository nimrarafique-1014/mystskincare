"use client";

import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { formatMoney } from "@/lib/format";
import { ProductImage } from "@/components/ProductImage";

export function CartClient() {
  const {
    cart,
    subtotal,
    hydrated,
    getProductById,
    storeConfig,
    updateQuantity,
    removeFromCart,
  } = useCart();

  const freeThreshold = storeConfig.freeShippingThreshold;
  const shippingFee = storeConfig.shippingFee;
  const shipping = subtotal >= freeThreshold ? 0 : shippingFee;

  if (!hydrated) {
    return (
      <>
        <div className="ph-h">
          <div className="w">
            <span className="eb">Your bag</span>
            <h1>Shopping Bag</h1>
          </div>
        </div>
        <div className="w" style={{ paddingTop: 40, minHeight: 240 }} />
      </>
    );
  }

  return (
    <>
      <div className="ph-h">
        <div className="w">
          <span className="eb">Your bag</span>
          <h1>Shopping Bag</h1>
        </div>
      </div>

      <div className="w" style={{ paddingTop: 40 }}>
        {!cart.length ? (
          <div className="emp">
            <h3>Your bag is empty</h3>
            <p style={{ marginBottom: 24 }}>Add something lovely to begin.</p>
            <Link className="btn" href="/shop">
              Shop Now
            </Link>
          </div>
        ) : (
          <div className="two">
            <div>
              {cart.map((item) => {
                const p = getProductById(item.id);
                if (!p) return null;
                return (
                  <div key={item.id} className="ln">
                    <ProductImage
                      image={p.image ?? p.cutoutImage}
                      alt={p.name}
                      typeLabel={p.type}
                      variantClass="sm"
                    />
                    <div>
                      <h4>
                        <Link href={`/product/${p.id}`}>{p.name}</Link>
                      </h4>
                      <small>
                        {p.size} · {formatMoney(p.price)}
                      </small>
                      <div className="q" style={{ marginTop: 10 }}>
                        <button
                          type="button"
                          onClick={() => updateQuantity(p.id, -1)}
                        >
                          −
                        </button>
                        <span>{item.q}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(p.id, 1)}
                        >
                          +
                        </button>
                      </div>
                      <br />
                      <button
                        type="button"
                        className="rm"
                        onClick={() => removeFromCart(p.id)}
                      >
                        Remove
                      </button>
                    </div>
                    <div>{formatMoney(p.price * item.q)}</div>
                  </div>
                );
              })}
            </div>

            <aside className="sm2">
              <h3>Order Summary</h3>
              <div className="sh">
                {subtotal >= freeThreshold
                  ? "You have free shipping"
                  : `Add ${formatMoney(freeThreshold - subtotal)} more for free shipping`}
              </div>
              <div className="bar">
                <i
                  style={{
                    width: `${Math.min(100, (subtotal / freeThreshold) * 100)}%`,
                  }}
                />
              </div>
              <div className="r">
                <span>Subtotal</span>
                <span>{formatMoney(subtotal)}</span>
              </div>
              <div className="r">
                <span>Shipping</span>
                <span>{shipping ? formatMoney(shipping) : "Free"}</span>
              </div>
              <div className="r t">
                <span>Total</span>
                <span>{formatMoney(subtotal + shipping)}</span>
              </div>
              <Link
                className="btn b"
                style={{ marginTop: 20 }}
                href="/checkout"
              >
                Proceed to Checkout
              </Link>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
