"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { PaymentMethod } from "@/types";
import { useCart } from "@/context/CartContext";
import { submitOrder, uploadOrderReceipt } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { CartClient } from "@/components/CartClient";

export function CheckoutClient() {
  const router = useRouter();
  const {
    cart,
    subtotal,
    hydrated,
    getProductById,
    storeConfig,
    clearCart,
    showToast,
  } = useCart();

  const onlineChannels = useMemo(
    () => storeConfig.paymentAccounts ?? [],
    [storeConfig.paymentAccounts]
  );

  const [payMethod, setPayMethod] = useState<PaymentMethod>("cod");
  const [onlineChannel, setOnlineChannel] = useState<string>("bank");
  const [senderBank, setSenderBank] = useState("");
  const [senderTitle, setSenderTitle] = useState("");
  const [senderAccount, setSenderAccount] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [receiptToken, setReceiptToken] = useState("");
  const [receiptName, setReceiptName] = useState("");
  const [receiptExpanded, setReceiptExpanded] = useState(false);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [receiptError, setReceiptError] = useState("");
  const receiptInputRef = useRef<HTMLInputElement | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (
      onlineChannels.length > 0 &&
      !onlineChannels.some((ch) => ch.id === onlineChannel)
    ) {
      setOnlineChannel(onlineChannels[0].id);
    }
  }, [onlineChannels, onlineChannel]);

  const freeThreshold = storeConfig.freeShippingThreshold;
  const shippingFee = storeConfig.shippingFee;
  const shipping = subtotal >= freeThreshold ? 0 : shippingFee;
  const orderTotal = subtotal + shipping;
  const activeChannel =
    onlineChannels.find((c) => c.id === onlineChannel) ?? onlineChannels[0];

  if (!hydrated) {
    return (
      <>
        <div className="ph-h">
          <div className="w">
            <span className="eb">Almost there</span>
            <h1>Checkout</h1>
          </div>
        </div>
        <div className="w" style={{ paddingTop: 40, minHeight: 240 }} />
      </>
    );
  }

  if (!cart.length) {
    return <CartClient />;
  }

  async function copyAccountValue(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      showToast(`${label} copied`);
    } catch {
      showToast("Copy unavailable in this browser");
    }
  }

  async function handleReceiptFile(file: File | undefined) {
    if (!file) return;
    setReceiptError("");
    if (file.size > 8 * 1024 * 1024) {
      const msg = "Receipt file must be under 8 MB.";
      setReceiptError(msg);
      showToast(msg);
      return;
    }

    setUploadingReceipt(true);
    try {
      const res = await uploadOrderReceipt(file);
      setReceiptUrl(res.url);
      setReceiptToken(res.receiptToken);
      setReceiptName(file.name);
      showToast("Payment receipt uploaded");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to upload payment receipt";
      setReceiptError(msg);
      showToast(msg);
    } finally {
      setUploadingReceipt(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg("");

    if (payMethod === "online") {
      if (
        !senderBank.trim() ||
        !senderTitle.trim() ||
        !senderAccount.trim() ||
        !transactionId.trim()
      ) {
        const msg =
          "Please fill in your Bank, Title, Account Number, and Transaction ID.";
        setReceiptError(msg);
        setErrorMsg(msg);
        showToast(msg);
        return;
      }
      if (uploadingReceipt) {
        const msg = "Please wait for your payment receipt upload to finish.";
        setErrorMsg(msg);
        showToast(msg);
        return;
      }
      if (!receiptUrl) {
        const msg =
          "Please attach your payment receipt screenshot or PDF before placing an online order.";
        setReceiptError(msg);
        setErrorMsg(msg);
        showToast(msg);
        return;
      }
    }

    setSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const rawNotes = String(formData.get("notes") ?? "").trim();
    const channelNote =
      payMethod === "online" && activeChannel
        ? `Paid To: ${activeChannel.label} (${activeChannel.title})`
        : "";
    const finalNotes = [channelNote, rawNotes].filter(Boolean).join(" | ");

    const payload = {
      name: String(formData.get("name") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      address: String(formData.get("address") ?? "").trim(),
      city: String(formData.get("city") ?? "").trim(),
      zip: String(formData.get("zip") ?? "").trim(),
      notes: finalNotes,
      pay: payMethod,
      receiptUrl: payMethod === "online" ? receiptUrl : undefined,
      receiptToken: payMethod === "online" ? receiptToken : undefined,
      senderBank: payMethod === "online" ? senderBank.trim() : undefined,
      senderTitle: payMethod === "online" ? senderTitle.trim() : undefined,
      senderAccount: payMethod === "online" ? senderAccount.trim() : undefined,
      transactionId: payMethod === "online" ? transactionId.trim() : undefined,
      items: cart
        .filter((item) => Boolean(getProductById(item.id)))
        .map((item) => ({ id: item.id, q: item.q })),
    };

    try {
      const { order, confirmationToken } = await submitOrder(payload);
      try {
        localStorage.setItem("myst_last", JSON.stringify(order));
      } catch {
        // Ignore storage write errors
      }
      clearCart();
      const tokenQs = confirmationToken
        ? `&token=${encodeURIComponent(confirmationToken)}`
        : "";
      router.push(`/confirmation?order=${encodeURIComponent(order.id)}${tokenQs}`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not place your order. Please try again.";
      setErrorMsg(msg);
      showToast(msg);
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="ph-h">
        <div className="w">
          <span className="eb">Almost there</span>
          <h1>Checkout</h1>
        </div>
      </div>

      <div className="w" style={{ paddingTop: 40 }}>
        {errorMsg ? (
          <div
            role="alert"
            style={{
              marginBottom: 20,
              padding: "14px 18px",
              borderRadius: 12,
              background: "#fdf2f0",
              border: "1px solid #e3b7af",
              color: "#8f2d1f",
              fontSize: 14,
            }}
          >
            {errorMsg}
          </div>
        ) : null}

        <form id="co" className="two" onSubmit={handleSubmit}>
          <div>
            <div className="bx">
              <h3>Contact &amp; Delivery</h3>
              <div className="fg">
                <div className="f">
                  <label className="k" htmlFor="co-name">
                    Full name
                  </label>
                  <input id="co-name" className="i" name="name" required />
                </div>
                <div>
                  <label className="k" htmlFor="co-email">
                    Email
                  </label>
                  <input
                    id="co-email"
                    className="i"
                    type="email"
                    name="email"
                    required
                  />
                </div>
                <div>
                  <label className="k" htmlFor="co-phone">
                    Phone
                  </label>
                  <input
                    id="co-phone"
                    className="i"
                    type="tel"
                    name="phone"
                    required
                  />
                </div>
                <div className="f">
                  <label className="k" htmlFor="co-address">
                    Address
                  </label>
                  <input id="co-address" className="i" name="address" required />
                </div>
                <div>
                  <label className="k" htmlFor="co-city">
                    City
                  </label>
                  <input id="co-city" className="i" name="city" required />
                </div>
                <div>
                  <label className="k" htmlFor="co-zip">
                    Postal code
                  </label>
                  <input id="co-zip" className="i" name="zip" />
                </div>
                <div className="f">
                  <label className="k" htmlFor="co-notes">
                    Order notes (optional)
                  </label>
                  <textarea id="co-notes" className="i" name="notes" rows={2} />
                </div>
              </div>
            </div>

            <div className="bx">
              <h3>Payment Method</h3>
              <label className="py">
                <input
                  type="radio"
                  name="pay"
                  value="cod"
                  checked={payMethod === "cod"}
                  onChange={() => setPayMethod("cod")}
                />
                <div>
                  <b>Cash on Delivery</b>
                  <span>Pay in cash when your order arrives at your doorstep.</span>
                </div>
              </label>
              <label className="py">
                <input
                  type="radio"
                  name="pay"
                  value="online"
                  checked={payMethod === "online"}
                  onChange={() => setPayMethod("online")}
                />
                <div>
                  <b>Online Payment</b>
                  <span>Pay digitally via HBL Bank Transfer or Easypaisa.</span>
                </div>
              </label>

              {payMethod === "online" ? (
                <div className="pay-panel" aria-live="polite">
                  {onlineChannels.length > 0 ? (
                    <div
                      className="pay-tabs"
                      role="tablist"
                      aria-label="Online transfer options"
                    >
                      {onlineChannels.map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          role="tab"
                          aria-selected={onlineChannel === ch.id}
                          className={
                            onlineChannel === ch.id ? "pay-tab on" : "pay-tab"
                          }
                          onClick={() => setOnlineChannel(ch.id)}
                        >
                          {ch.label}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  <div className="pay-box">
                    <div className="pay-amt">
                      <span>Amount to Transfer</span>
                      <b>{formatMoney(orderTotal)}</b>
                    </div>

                    {activeChannel ? (
                      <div className="pay-grid">
                        <div>
                          <small>Bank / Service</small>
                          <span>{activeChannel.provider}</span>
                        </div>
                        <div>
                          <small>Account Title</small>
                          <span>{activeChannel.title}</span>
                        </div>
                        {activeChannel.account ? (
                          <div>
                            <small>Mobile Number</small>
                            <div className="pay-copy-row">
                              <span>{activeChannel.account}</span>
                              <button
                                type="button"
                                className="pay-copy"
                                onClick={() =>
                                  void copyAccountValue(
                                    activeChannel.account!,
                                    "Account number"
                                  )
                                }
                              >
                                Copy
                              </button>
                            </div>
                          </div>
                        ) : null}
                        {activeChannel.iban ? (
                          <div style={{ gridColumn: "1 / -1" }}>
                            <small>IBAN</small>
                            <div className="pay-copy-row">
                              <span>{activeChannel.iban}</span>
                              <button
                                type="button"
                                className="pay-copy"
                                onClick={() =>
                                  void copyAccountValue(
                                    activeChannel.iban!,
                                    "IBAN"
                                  )
                                }
                              >
                                Copy
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="rcp-wrap">
                      <div className="rcp-head">Payment Details</div>

                      <div className="rcp-sender">
                        <div>
                          <label className="k" htmlFor="senderBank">
                            Bank
                          </label>
                          <input
                            id="senderBank"
                            className="i"
                            list="pk-payment-providers"
                            placeholder="HBL, JazzCash, Easypaisa..."
                            value={senderBank}
                            onChange={(e) => setSenderBank(e.target.value)}
                            required={payMethod === "online"}
                          />
                          <datalist id="pk-payment-providers">
                            <option value="JazzCash" />
                            <option value="Easypaisa" />
                            <option value="HBL" />
                            <option value="UBL" />
                            <option value="Meezan Bank" />
                            <option value="SadaPay" />
                            <option value="Nayapay" />
                            <option value="Allied Bank" />
                            <option value="MCB Bank" />
                            <option value="Bank Alfalah" />
                            <option value="Faysal Bank" />
                          </datalist>
                        </div>

                        <div>
                          <label className="k" htmlFor="senderTitle">
                            Title
                          </label>
                          <input
                            id="senderTitle"
                            className="i"
                            placeholder="Account title"
                            value={senderTitle}
                            onChange={(e) => setSenderTitle(e.target.value)}
                            required={payMethod === "online"}
                          />
                        </div>

                        <div>
                          <label className="k" htmlFor="senderAccount">
                            Account Number
                          </label>
                          <input
                            id="senderAccount"
                            className="i"
                            placeholder="Account number or IBAN"
                            value={senderAccount}
                            onChange={(e) => setSenderAccount(e.target.value)}
                            required={payMethod === "online"}
                          />
                        </div>

                        <div>
                          <label className="k" htmlFor="transactionId">
                            Transaction ID
                          </label>
                          <input
                            id="transactionId"
                            className="i"
                            placeholder="Transaction ID"
                            value={transactionId}
                            onChange={(e) => setTransactionId(e.target.value)}
                            required={payMethod === "online"}
                          />
                        </div>
                      </div>

                      <input
                        ref={receiptInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,application/pdf"
                        style={{ display: "none" }}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          setReceiptExpanded(false);
                          void handleReceiptFile(f);
                          e.currentTarget.value = "";
                        }}
                      />

                      {receiptUrl ? (
                        <div>
                          <div className="rcp-prev">
                            {receiptUrl.toLowerCase().endsWith(".pdf") ? (
                              <div className="rcp-pdf">PDF</div>
                            ) : (
                              <img
                                src={receiptUrl}
                                alt="Uploaded payment receipt"
                                className="rcp-thumb"
                                onClick={() => setReceiptExpanded((prev) => !prev)}
                                style={{ cursor: "pointer" }}
                              />
                            )}
                            <div className="rcp-meta">
                              <b>{receiptName || "Payment Receipt"}</b>
                              <span>Receipt attached</span>
                            </div>
                            <div className="rcp-actions">
                              <button
                                type="button"
                                className="pay-copy"
                                onClick={() =>
                                  setReceiptExpanded((prev) => !prev)
                                }
                              >
                                {receiptExpanded ? "Hide" : "View"}
                              </button>
                              <button
                                type="button"
                                className="pay-copy"
                                onClick={() => receiptInputRef.current?.click()}
                                disabled={uploadingReceipt}
                              >
                                Change
                              </button>
                              <button
                                type="button"
                                className="pay-copy"
                                onClick={() => {
                                  setReceiptUrl("");
                                  setReceiptToken("");
                                  setReceiptName("");
                                  setReceiptError("");
                                  setReceiptExpanded(false);
                                }}
                                disabled={uploadingReceipt}
                              >
                                Remove
                              </button>
                            </div>
                          </div>

                          {receiptExpanded ? (
                            receiptUrl.toLowerCase().endsWith(".pdf") ? (
                              <iframe
                                title="Receipt PDF Preview"
                                src={receiptUrl}
                                style={{
                                  width: "100%",
                                  height: 360,
                                  border: "1px solid var(--line)",
                                  borderRadius: 10,
                                  marginTop: 10,
                                  background: "#fff",
                                }}
                              />
                            ) : (
                              <img
                                src={receiptUrl}
                                alt="Expanded payment receipt"
                                className="rcp-fullimg"
                              />
                            )
                          ) : null}
                        </div>
                      ) : (
                        <div className="rcp-row">
                          <span className="k">Payment Receipt</span>
                          <button
                            type="button"
                            className="rcp-btn"
                            disabled={uploadingReceipt}
                            onClick={() => receiptInputRef.current?.click()}
                          >
                            {uploadingReceipt
                              ? "Uploading..."
                              : "Choose Receipt"}
                          </button>
                        </div>
                      )}

                      {receiptError ? (
                        <div className="rcp-err">{receiptError}</div>
                      ) : null}
                    </div>

                    <p className="pay-note">
                      Transfer <b>{formatMoney(orderTotal)}</b> and upload your
                      receipt to place your order.
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <aside className="sm2">
            <h3>Your Order</h3>
            {cart.map((item) => {
              const p = getProductById(item.id);
              if (!p) return null;
              return (
                <div key={item.id} className="r">
                  <span>
                    {p.name} × {item.q}
                  </span>
                  <span>{formatMoney(p.price * item.q)}</span>
                </div>
              );
            })}
            <div className="r" style={{ marginTop: 8 }}>
              <span>Shipping</span>
              <span>{shipping ? formatMoney(shipping) : "Free"}</span>
            </div>
            <div className="r t">
              <span>Total</span>
              <span>{formatMoney(orderTotal)}</span>
            </div>
            <button
              type="submit"
              className="btn b"
              style={{ marginTop: 20 }}
              disabled={submitting}
            >
              {submitting ? "Placing Order..." : "Place Order"}
            </button>
          </aside>
        </form>
      </div>
    </>
  );
}
