import {
  getPaymentAccounts,
  getSiteUrl,
  type PaymentAccountConfig,
} from "../lib/config.js";

export interface OrderEmailPayload {
  orderNumber: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zip?: string;
  notes?: string;
  subtotal?: number;
  shipping?: number;
  total: number;
  paymentMethod: string;
  receiptUrl?: string;
  senderBank?: string;
  senderTitle?: string;
  senderAccount?: string;
  transactionId?: string;
  status?: string;
  currency?: string;
  paymentAccounts?: PaymentAccountConfig[];
  items: {
    productName: string;
    productSize?: string;
    unitPrice?: number;
    quantity: number;
    lineTotal: number;
  }[];
}

export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

interface PillPalette {
  bg: string;
  border: string;
  text: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtMoney(amount: number): string {
  const currency = process.env.CURRENCY_SYMBOL ?? "PKR ";
  const rounded = Math.round(amount * 100) / 100;
  const formatted = Number.isInteger(rounded)
    ? rounded.toLocaleString("en-PK")
    : rounded.toLocaleString("en-PK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
  return `${currency}${formatted}`;
}

function wrapBrandedEmail(opts: {
  logoSrc: string;
  preheader: string;
  bodyHtml: string;
}): string {
  const storeName = process.env.STORE_NAME ?? "MYST Skin Care";
  const siteUrl = getSiteUrl();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${escapeHtml(storeName)}</title>
</head>
<body style="margin:0;padding:0;background-color:#faf8f4;color:#1f1d1a;font-family:'Jost',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(opts.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#faf8f4;width:100%;border-collapse:collapse;">
    <tr>
      <td align="center" style="padding:28px 16px 36px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e8e2d8;border-radius:18px;overflow:hidden;border-collapse:separate;">
          <tr>
            <td align="center" style="padding:28px 32px 22px;background-color:#fffdf9;border-bottom:2px solid #e6dac8;">
              <a href="${escapeHtml(siteUrl)}" style="text-decoration:none;display:inline-block;">
                <img src="${escapeHtml(opts.logoSrc)}" alt="MYST SKINCARE" style="height:48px;width:auto;display:block;margin:0 auto;border:0;" />
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 32px 30px;background-color:#ffffff;">
              ${opts.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#3a3c39;color:#ffffff;padding:24px 24px;text-align:center;">
              <div style="font-family:'Cormorant Garamond',Georgia,serif;font-size:19px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;margin-bottom:6px;color:#ffffff;">
                MYST SKINCARE
              </div>
              <div style="font-size:12.5px;color:#e5ded3;margin:0;">
                Beauty begins with mindful care.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildPillHtml(label: string, pill: PillPalette): string {
  return `<span style="display:inline-block;padding:6px 16px;border-radius:999px;background-color:${escapeHtml(pill.bg)};border:1px solid ${escapeHtml(pill.border)};font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:${escapeHtml(pill.text)};font-weight:600;line-height:1.2;">${escapeHtml(label)}</span>`;
}

function buildItemsTableHtml(items: OrderEmailPayload["items"]): string {
  const rows = items
    .map(
      (i) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #f0ebe2;color:#1f1d1a;font-size:14px;line-height:1.45;">
          <strong style="font-weight:600;">${escapeHtml(i.productName)}</strong>${
            i.productSize
              ? ` <span style="color:#787166;font-size:12.5px;">(${escapeHtml(i.productSize)})</span>`
              : ""
          }
        </td>
        <td style="padding:12px 10px;border-bottom:1px solid #f0ebe2;color:#484a47;text-align:center;font-size:13.5px;white-space:nowrap;">
          &times;${i.quantity}
        </td>
        <td style="padding:12px 0;border-bottom:1px solid #f0ebe2;color:#1f1d1a;text-align:right;font-weight:600;font-size:14px;white-space:nowrap;">
          ${escapeHtml(fmtMoney(i.lineTotal))}
        </td>
      </tr>`
    )
    .join("");

  return `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;margin:4px 0 14px;">
    <thead>
      <tr>
        <th align="left" style="padding:0 0 9px;font-size:10.5px;letter-spacing:0.16em;text-transform:uppercase;color:#787166;border-bottom:1px solid #e6dac8;font-weight:600;">Product</th>
        <th align="center" style="padding:0 10px 9px;font-size:10.5px;letter-spacing:0.16em;text-transform:uppercase;color:#787166;border-bottom:1px solid #e6dac8;font-weight:600;">Qty</th>
        <th align="right" style="padding:0 0 9px;font-size:10.5px;letter-spacing:0.16em;text-transform:uppercase;color:#787166;border-bottom:1px solid #e6dac8;font-weight:600;">Amount</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function buildOrderDetailsListHtml(rows: { label: string; value: string }[]): string {
  const cells = rows
    .map(
      (r) => `
      <tr>
        <td valign="top" style="padding:6px 12px 6px 0;width:142px;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#787166;font-weight:600;">
          ${escapeHtml(r.label)}
        </td>
        <td valign="top" style="padding:6px 0;font-size:13.5px;color:#2c2925;line-height:1.5;">
          ${escapeHtml(r.value)}
        </td>
      </tr>`
    )
    .join("");

  return `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;padding:12px 0;border-top:1px solid #efe9df;border-bottom:1px solid #efe9df;margin:20px 0 22px;">
    <tbody>${cells}</tbody>
  </table>`;
}

const TRACKING_STEPS = [
  { key: "PENDING", label: "Placed" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PROCESSING", label: "Preparing" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
] as const;

function buildTrackingStepperHtml(status: string): string {
  const normalized = status.toUpperCase();
  if (normalized === "REJECTED" || normalized === "CANCELLED") {
    return "";
  }

  const activeIdx = Math.max(
    0,
    TRACKING_STEPS.findIndex((s) => s.key === normalized)
  );

  const stepColumns = TRACKING_STEPS.map((step, idx) => {
    const done = idx < activeIdx;
    const current = idx === activeIdx;
    const reached = idx <= activeIdx;
    const leftLineColor = idx === 0 ? "transparent" : idx <= activeIdx ? "#b0916d" : "#e6dfd3";
    const rightLineColor =
      idx === TRACKING_STEPS.length - 1
        ? "transparent"
        : idx < activeIdx
        ? "#b0916d"
        : "#e6dfd3";

    const circleStyle = current
      ? "width:22px;height:22px;border-radius:999px;background-color:#484a47;color:#ffffff;border:2px solid #b0916d;font-size:10px;font-weight:700;line-height:20px;text-align:center;"
      : done
      ? "width:20px;height:20px;border-radius:999px;background-color:#b0916d;color:#ffffff;font-size:10px;font-weight:700;line-height:20px;text-align:center;"
      : "width:18px;height:18px;border-radius:999px;background-color:#f2ece2;color:#9b9285;border:1px solid #ddd4c6;font-size:9.5px;font-weight:600;line-height:18px;text-align:center;";

    const marker = done ? "&#10003;" : String(idx + 1);
    const labelColor = current ? "#1f1d1a" : reached ? "#5c5347" : "#a39a8c";
    const labelWeight = current ? "700" : reached ? "600" : "400";

    return `
      <td width="20%" valign="top" align="center" style="padding:0;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;">
          <tr>
            <td width="50%" valign="middle" style="padding:0;">
              <div style="height:2px;background-color:${leftLineColor};font-size:0;line-height:0;">&nbsp;</div>
            </td>
            <td valign="middle" align="center" style="padding:0 2px;">
              <div style="${circleStyle}">${marker}</div>
            </td>
            <td width="50%" valign="middle" style="padding:0;">
              <div style="height:2px;background-color:${rightLineColor};font-size:0;line-height:0;">&nbsp;</div>
            </td>
          </tr>
        </table>
        <div style="margin-top:8px;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:${labelColor};font-weight:${labelWeight};line-height:1.25;">
          ${escapeHtml(step.label)}
        </div>
      </td>`;
  }).join("");

  return `
    <div style="margin:22px 0 8px;padding:14px 0 10px;border-top:1px solid #efe9df;">
      <div style="font-size:10.5px;letter-spacing:0.18em;text-transform:uppercase;color:#787166;text-align:center;margin-bottom:14px;font-weight:600;">
        Order Tracking
      </div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;">
        <tr>${stepColumns}</tr>
      </table>
    </div>`;
}

export function buildCustomerOrderEmail(
  payload: OrderEmailPayload,
  logoSrc: string
): RenderedEmail {
  const siteUrl = getSiteUrl();
  const isOnline = payload.paymentMethod === "online";
  const payLabel = isOnline
    ? "Online Digital Transfer"
    : "Cash on Delivery (COD)";

  const accounts =
    payload.paymentAccounts && payload.paymentAccounts.length > 0
      ? payload.paymentAccounts
      : getPaymentAccounts();
  const bankAcct = accounts.find((a) => a.id === "bank");
  const epAcct = accounts.find((a) => a.id === "easypaisa");

  const accountHtmlLines = [
    bankAcct
      ? `<strong>Option 1 &mdash; ${escapeHtml(bankAcct.provider)}:</strong> ${escapeHtml(bankAcct.title)} &middot; IBAN: <code>${escapeHtml(bankAcct.iban ?? "")}</code>`
      : "",
    epAcct
      ? `<strong>Option ${bankAcct ? "2" : "1"} &mdash; ${escapeHtml(epAcct.provider)}:</strong> ${escapeHtml(epAcct.title)} &middot; Mobile: <code>${escapeHtml(epAcct.account ?? "")}</code>`
      : "",
  ]
    .filter(Boolean)
    .join("<br/>");

  const onlineInstructionsHtml =
    isOnline && accountHtmlLines
      ? `
      <div style="margin:0 0 22px;padding:12px 16px;border-left:2px solid #b0916d;background-color:#fbf9f4;font-size:13px;color:#433f39;line-height:1.65;">
        <div style="font-size:10.5px;letter-spacing:0.16em;text-transform:uppercase;color:#8b6c46;font-weight:600;margin-bottom:6px;">
          Online Payment Transfer Reference
        </div>
        <div>${accountHtmlLines}</div>
        <div style="margin-top:6px;font-size:12px;color:#6c665d;">
          Transfer amount: <strong>${escapeHtml(fmtMoney(payload.total))}</strong>
        </div>
      </div>`
      : "";

  const subtotalVal = payload.subtotal ?? payload.total;
  const shippingVal = payload.shipping ?? 0;

  const detailRows: { label: string; value: string }[] = [
    { label: "Order Number", value: payload.orderNumber },
    { label: "Payment", value: payLabel },
    { label: "Phone", value: payload.phone },
    {
      label: "Address",
      value: `${payload.address}, ${payload.city}${payload.zip ? ` (${payload.zip})` : ""}`,
    },
  ];
  if (payload.notes) {
    detailRows.push({ label: "Notes", value: payload.notes });
  }

  const bodyHtml = `
    <div style="text-align:center;margin-bottom:10px;">
      ${buildPillHtml(`Order Placed · ${payload.orderNumber}`, {
        bg: "#f5efe4",
        border: "#dfd1b8",
        text: "#7c5e3a",
      })}
      <h1 style="margin:16px 0 8px;font-family:'Cormorant Garamond',Georgia,serif;font-size:33px;font-weight:600;line-height:1.12;color:#1f1d1a;">
        Thank you, ${escapeHtml(payload.customerName)}
      </h1>
      <p style="margin:0 auto;max-width:440px;font-size:14.5px;color:#544e46;line-height:1.6;">
        We&apos;ve received your order and will notify you at every step of your delivery.
      </p>
    </div>

    ${buildTrackingStepperHtml(payload.status || "PENDING")}
    ${buildOrderDetailsListHtml(detailRows)}
    ${onlineInstructionsHtml}
    ${buildItemsTableHtml(payload.items)}

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;max-width:250px;margin-left:auto;border-collapse:collapse;font-size:13.5px;color:#544e46;">
      <tr>
        <td style="padding:4px 0;">Subtotal</td>
        <td align="right" style="padding:4px 0;">${escapeHtml(fmtMoney(subtotalVal))}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;">Shipping</td>
        <td align="right" style="padding:4px 0;">${shippingVal > 0 ? escapeHtml(fmtMoney(shippingVal)) : "Free"}</td>
      </tr>
      <tr>
        <td style="padding:10px 0 0;border-top:1px solid #e6dac8;font-size:16px;font-weight:600;color:#1f1d1a;">Total</td>
        <td align="right" style="padding:10px 0 0;border-top:1px solid #e6dac8;font-size:16px;font-weight:600;color:#484a47;">${escapeHtml(fmtMoney(payload.total))}</td>
      </tr>
    </table>

    <div style="text-align:center;margin-top:28px;">
      <a href="${escapeHtml(siteUrl)}" style="display:inline-block;padding:13px 32px;background-color:#484a47;color:#ffffff;border-radius:999px;font-size:11.5px;letter-spacing:0.18em;text-transform:uppercase;text-decoration:none;font-weight:500;">
        Visit MYST Store
      </a>
    </div>
    <p style="text-align:center;margin:14px 0 0;font-size:12px;color:#787166;">
      Orders typically dispatch within 1&ndash;2 working days.
    </p>`;

  const textLines = payload.items
    .map(
      (i) =>
        `- ${i.productName}${i.productSize ? ` (${i.productSize})` : ""} x ${i.quantity}: ${fmtMoney(i.lineTotal)}`
    )
    .join("\n");

  const onlineTextLines = [
    bankAcct ? `- ${bankAcct.provider}: ${bankAcct.title} | IBAN: ${bankAcct.iban ?? ""}` : "",
    epAcct ? `- ${epAcct.provider}: ${epAcct.title} | ${epAcct.account ?? ""}` : "",
  ].filter(Boolean);
  const onlineText =
    isOnline && onlineTextLines.length
      ? `\nTransfer Details:\n${onlineTextLines.join("\n")}\n`
      : "";

  return {
    subject: `Order Placed · ${payload.orderNumber} — MYST SKINCARE`,
    text: `Thank you for your order, ${payload.customerName}.\n\nOrder: ${payload.orderNumber}\nPayment: ${payLabel}\n${onlineText}\nItems:\n${textLines}\n\nTotal: ${fmtMoney(payload.total)}\nDelivery Address: ${payload.address}, ${payload.city}\nVisit MYST Store: ${siteUrl}\n\nMYST SKINCARE — Beauty begins with mindful care.`,
    html: wrapBrandedEmail({
      logoSrc,
      preheader: `Thank you, ${payload.customerName}. Your order ${payload.orderNumber} (${fmtMoney(payload.total)}) has been placed.`,
      bodyHtml,
    }),
  };
}

export function buildAdminOrderAlertEmail(
  payload: OrderEmailPayload,
  logoSrc: string
): RenderedEmail {
  const siteUrl = getSiteUrl();
  const payLabel =
    payload.paymentMethod === "online"
      ? "Online Digital Transfer"
      : "Cash on Delivery (COD)";

  const detailRows: { label: string; value: string }[] = [
    { label: "Customer", value: payload.customerName },
    { label: "Email", value: payload.email },
    { label: "Phone", value: payload.phone },
    {
      label: "Address",
      value: `${payload.address}, ${payload.city}${payload.zip ? ` (${payload.zip})` : ""}`,
    },
    { label: "Payment", value: payLabel },
  ];
  if (payload.notes) {
    detailRows.push({ label: "Order Notes", value: payload.notes });
  }
  if (payload.senderBank || payload.senderTitle || payload.senderAccount || payload.transactionId) {
    const senderSummary = [
      payload.senderBank ? `Bank/Wallet: ${payload.senderBank}` : "",
      payload.senderTitle ? `Title: ${payload.senderTitle}` : "",
      payload.senderAccount ? `Account: ${payload.senderAccount}` : "",
      payload.transactionId ? `Transaction ID: ${payload.transactionId}` : "",
    ]
      .filter(Boolean)
      .join(" | ");
    if (senderSummary) {
      detailRows.push({ label: "Sender Info", value: senderSummary });
    }
  }
  if (payload.receiptUrl) {
    const resolvedReceipt = payload.receiptUrl.startsWith("http")
      ? payload.receiptUrl
      : `${siteUrl}${payload.receiptUrl}`;
    detailRows.push({ label: "Payment Receipt", value: resolvedReceipt });
  }

  const bodyHtml = `
    <div style="text-align:center;margin-bottom:8px;">
      ${buildPillHtml(`New Order Alert · ${payload.orderNumber}`, {
        bg: "#fdf2dc",
        border: "#efd29b",
        text: "#8f5613",
      })}
      <h1 style="margin:16px 0 8px;font-family:'Cormorant Garamond',Georgia,serif;font-size:31px;font-weight:600;line-height:1.12;color:#1f1d1a;">
        Order ${escapeHtml(payload.orderNumber)} &mdash; ${escapeHtml(fmtMoney(payload.total))}
      </h1>
      <p style="margin:0;font-size:14.5px;color:#544e46;line-height:1.6;">
        Placed by <strong>${escapeHtml(payload.customerName)}</strong> via ${escapeHtml(payLabel)}.
      </p>
    </div>

    ${buildOrderDetailsListHtml(detailRows)}
    ${buildItemsTableHtml(payload.items)}

    <div style="text-align:right;font-size:16px;font-weight:600;color:#1f1d1a;padding-top:10px;border-top:1px solid #e6dac8;">
      Order Total: <span style="color:#484a47;">${escapeHtml(fmtMoney(payload.total))}</span>
    </div>

    <div style="text-align:center;margin-top:26px;">
      <a href="${escapeHtml(siteUrl)}" style="display:inline-block;padding:13px 32px;background-color:#484a47;color:#ffffff;border-radius:999px;font-size:11.5px;letter-spacing:0.18em;text-transform:uppercase;text-decoration:none;font-weight:500;">
        Visit MYST Store
      </a>
    </div>`;

  const textLines = payload.items
    .map(
      (i) =>
        `- ${i.productName}${i.productSize ? ` (${i.productSize})` : ""} x ${i.quantity}: ${fmtMoney(i.lineTotal)}`
    )
    .join("\n");

  return {
    subject: `New MYST Order ${payload.orderNumber} · ${fmtMoney(payload.total)}`,
    text: `New MYST Order Received: ${payload.orderNumber}\nCustomer: ${payload.customerName}\nEmail: ${payload.email}\nPhone: ${payload.phone}\nPayment: ${payLabel}\nAddress: ${payload.address}, ${payload.city}\nNotes: ${payload.notes ?? "-"}\n\nItems:\n${textLines}\n\nTotal: ${fmtMoney(payload.total)}\nVisit MYST Store: ${siteUrl}`,
    html: wrapBrandedEmail({
      logoSrc,
      preheader: `New order ${payload.orderNumber} from ${payload.customerName} (${fmtMoney(payload.total)})`,
      bodyHtml,
    }),
  };
}

interface StatusConfig {
  badge: string;
  heading: string;
  message: string;
  note?: string;
  pill: PillPalette;
}

const STATUS_MAP: Record<string, StatusConfig> = {
  PENDING: {
    badge: "Order Pending",
    heading: "Your order is awaiting review",
    message:
      "Your MYST order is currently pending verification. We will notify you as soon as our team confirms it.",
    pill: {
      bg: "#fef3c7",
      border: "#f5d07a",
      text: "#92400e",
    },
  },
  CONFIRMED: {
    badge: "Order Confirmed",
    heading: "Your order has been confirmed",
    message:
      "Our team has confirmed your order and started preparing your skincare essentials.",
    pill: {
      bg: "#e7f4ea",
      border: "#b7dfc2",
      text: "#1f6335",
    },
  },
  PROCESSING: {
    badge: "Order In Preparation",
    heading: "Your essentials are being packed",
    message:
      "We are carefully packing and quality-checking your skincare routine before dispatch.",
    pill: {
      bg: "#eaeefc",
      border: "#c6d0f5",
      text: "#364694",
    },
  },
  SHIPPED: {
    badge: "Order Dispatched",
    heading: "Your MYST order is on the way",
    message:
      "Your order has been handed over to our delivery partner and will arrive shortly.",
    pill: {
      bg: "#e5f5f3",
      border: "#aee2dc",
      text: "#12635d",
    },
  },
  DELIVERED: {
    badge: "Order Delivered",
    heading: "Your order has been delivered",
    message:
      "Your MYST parcel has arrived! We hope our essentials bring calm and radiance to your daily ritual.",
    pill: {
      bg: "#dff3ea",
      border: "#9edbc2",
      text: "#0d5c43",
    },
  },
  REJECTED: {
    badge: "Order Rejected",
    heading: "Your order could not be accepted",
    message:
      "Unfortunately, your order was marked as rejected during verification (for example due to unverified payment or stock unavailability).",
    note: "If an online transfer was made or you believe this is an error, please reply directly to this email with your order number and payment receipt.",
    pill: {
      bg: "#fbe8e8",
      border: "#f1b8b8",
      text: "#9e2525",
    },
  },
  CANCELLED: {
    badge: "Order Cancelled",
    heading: "Your order has been cancelled",
    message:
      "Your MYST order has been cancelled. If you would like to place a new order or have any questions, we are happy to help.",
    note: "Need assistance? Reply directly to this email anytime and our care team will respond promptly.",
    pill: {
      bg: "#fceee5",
      border: "#f4c7ad",
      text: "#9e4419",
    },
  },
};

export function buildOrderStatusEmail(
  payload: OrderEmailPayload & { status: string },
  logoSrc: string
): RenderedEmail {
  const siteUrl = getSiteUrl();
  const normalizedStatus = payload.status.trim().toUpperCase();
  const info = STATUS_MAP[normalizedStatus] ?? {
    badge: normalizedStatus,
    heading: `Order status updated: ${normalizedStatus}`,
    message: "Your MYST SKINCARE order status has been updated.",
    pill: {
      bg: "#f5efe4",
      border: "#dfd1b8",
      text: "#484a47",
    },
  };

  const trackingHtml = buildTrackingStepperHtml(normalizedStatus);
  const noteHtml = info.note
    ? `
      <div style="margin:0 0 20px;padding:11px 15px;border-left:2px solid #b0916d;background-color:#fbf9f4;font-size:13px;color:#544e46;line-height:1.55;">
        ${escapeHtml(info.note)}
      </div>`
    : "";

  const detailRows: { label: string; value: string }[] = [
    { label: "Customer", value: payload.customerName },
    { label: "Order Number", value: payload.orderNumber },
    { label: "Status", value: info.badge },
    { label: "Order Total", value: fmtMoney(payload.total) },
    { label: "Address", value: `${payload.address}, ${payload.city}` },
  ];

  const bodyHtml = `
    <div style="text-align:center;margin-bottom:10px;">
      ${buildPillHtml(`${info.badge} · ${payload.orderNumber}`, info.pill)}
      <h1 style="margin:16px 0 8px;font-family:'Cormorant Garamond',Georgia,serif;font-size:32px;font-weight:600;line-height:1.12;color:#1f1d1a;">
        ${escapeHtml(info.heading)}
      </h1>
      <p style="margin:0 auto;max-width:440px;font-size:14.5px;color:#544e46;line-height:1.6;">
        ${escapeHtml(info.message)}
      </p>
    </div>

    ${trackingHtml}
    ${buildOrderDetailsListHtml(detailRows)}
    ${noteHtml}
    ${buildItemsTableHtml(payload.items)}

    <div style="text-align:center;margin-top:26px;">
      <a href="${escapeHtml(siteUrl)}" style="display:inline-block;padding:13px 32px;background-color:#484a47;color:#ffffff;border-radius:999px;font-size:11.5px;letter-spacing:0.18em;text-transform:uppercase;text-decoration:none;font-weight:500;">
        Visit MYST Store
      </a>
    </div>`;

  return {
    subject: `${info.badge} · ${payload.orderNumber} — MYST SKINCARE`,
    text: `${info.heading}\n\nOrder: ${payload.orderNumber}\nStatus: ${info.badge}\nTotal: ${fmtMoney(payload.total)}\n\n${info.message}${info.note ? `\n\n${info.note}` : ""}\n\nVisit MYST Store: ${siteUrl}\nMYST SKINCARE — Beauty begins with mindful care.`,
    html: wrapBrandedEmail({
      logoSrc,
      preheader: `${payload.orderNumber} (${info.badge}): ${info.heading}`,
      bodyHtml,
    }),
  };
}

export function buildNewsletterWelcomeEmail(
  email: string,
  logoSrc: string
): RenderedEmail {
  const siteUrl = getSiteUrl();

  const bodyHtml = `
    <div style="text-align:center;margin-bottom:24px;">
      ${buildPillHtml("Welcome to MYST", {
        bg: "#f7ecef",
        border: "#e4c4ca",
        text: "#7a4952",
      })}
      <h1 style="margin:16px 0 8px;font-family:'Cormorant Garamond',Georgia,serif;font-size:33px;font-weight:600;line-height:1.12;color:#1f1d1a;">
        A little love for your skin
      </h1>
      <p style="margin:0 auto;max-width:440px;font-size:14.5px;color:#544e46;line-height:1.65;">
        Thank you for joining the MYST SKINCARE community (${escapeHtml(email)}). You&apos;ll be the first to know about new botanical formulas and skincare notes.
      </p>
    </div>

    <div style="padding:18px 0;border-top:1px solid #efe9df;border-bottom:1px solid #efe9df;margin-bottom:26px;text-align:center;">
      <div style="font-family:'Cormorant Garamond',Georgia,serif;font-size:21px;font-weight:600;color:#1f1d1a;margin-bottom:6px;">
        Cleanse &middot; Treat &middot; Moisturize
      </div>
      <div style="font-size:13.5px;color:#544e46;line-height:1.55;">
        Thoughtfully formulated essentials for calm, mindful everyday skin.
      </div>
    </div>

    <div style="text-align:center;">
      <a href="${escapeHtml(siteUrl)}" style="display:inline-block;padding:13px 32px;background-color:#484a47;color:#ffffff;border-radius:999px;font-size:11.5px;letter-spacing:0.18em;text-transform:uppercase;text-decoration:none;font-weight:500;">
        Visit MYST Store
      </a>
    </div>`;

  return {
    subject: "Welcome to MYST SKINCARE — Beauty begins with mindful care",
    text: `Welcome to MYST SKINCARE (${email}).\n\nThank you for joining our community.\nVisit MYST Store: ${siteUrl}\n\nMYST SKINCARE — Beauty begins with mindful care.`,
    html: wrapBrandedEmail({
      logoSrc,
      preheader: "Welcome to MYST SKINCARE — mindful botanical essentials.",
      bodyHtml,
    }),
  };
}
