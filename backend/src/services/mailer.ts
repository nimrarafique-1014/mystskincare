import fs from "node:fs";
import path from "node:path";
import { createTransport } from "nodemailer";
import { getSiteUrl } from "../lib/config.js";
import { getLiveStoreSettings } from "../lib/serialize.js";
import {
  buildAdminOrderAlertEmail,
  buildCustomerOrderEmail,
  buildNewsletterWelcomeEmail,
  buildOrderStatusEmail,
  type OrderEmailPayload,
} from "./emailTemplates.js";

export type { OrderEmailPayload };
export type EmailPreviewKind =
  | "order-customer"
  | "order-admin"
  | "status-update"
  | "welcome";

export function isSmtpEnabled(): boolean {
  return (
    process.env.SMTP_ENABLED === "true" &&
    Boolean(process.env.SMTP_HOST?.trim()) &&
    Boolean(process.env.SMTP_USER?.trim()) &&
    Boolean(process.env.SMTP_PASS?.trim())
  );
}

export function getSmtpSummary() {
  return {
    enabled: isSmtpEnabled(),
    rawEnabled: process.env.SMTP_ENABLED === "true",
    hostConfigured: Boolean(process.env.SMTP_HOST?.trim()),
    userConfigured: Boolean(process.env.SMTP_USER?.trim()),
    passConfigured: Boolean(process.env.SMTP_PASS?.trim()),
    fromConfigured: Boolean(process.env.SMTP_FROM?.trim()),
    adminNotifyConfigured: Boolean(process.env.ADMIN_NOTIFY_EMAIL?.trim()),
    host: process.env.SMTP_HOST?.trim() || "",
    port: Number(process.env.SMTP_PORT ?? "587"),
  };
}

function getLocalLogoPath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), "../frontend/public/images/logo.png"),
    path.resolve(process.cwd(), "public/images/logo.png"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function getEmailLogoConfig(): {
  logoSrc: string;
  attachments: { filename: string; path: string; cid: string }[];
} {
  const configuredUrl = process.env.STORE_LOGO_URL?.trim();
  if (configuredUrl) {
    return { logoSrc: configuredUrl, attachments: [] };
  }

  const localLogo = getLocalLogoPath();
  if (localLogo) {
    return {
      logoSrc: "cid:myst-logo",
      attachments: [
        {
          filename: "myst-logo.png",
          path: localLogo,
          cid: "myst-logo",
        },
      ],
    };
  }

  const siteUrl = getSiteUrl();
  return { logoSrc: `${siteUrl}/images/logo.png`, attachments: [] };
}

function createTransporter() {
  const port = Number(process.env.SMTP_PORT ?? "587");
  const secure = process.env.SMTP_SECURE === "true" || port === 465;

  return createTransport({
    host: process.env.SMTP_HOST?.trim(),
    port,
    secure,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASS
        ? {
            user: process.env.SMTP_USER.trim(),
            pass: process.env.SMTP_PASS.trim(),
          }
        : undefined,
  });
}

export async function verifySmtpConnection(): Promise<{
  ok: boolean;
  message: string;
}> {
  if (!isSmtpEnabled()) {
    return {
      ok: false,
      message:
        "SMTP is currently disabled. Fill SMTP_HOST, SMTP_USER, SMTP_PASS and set SMTP_ENABLED=\"true\" in backend/.env.",
    };
  }

  try {
    const transporter = createTransporter();
    await transporter.verify();
    return { ok: true, message: "SMTP connection verified successfully." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "SMTP verification failed",
    };
  }
}

export async function sendOrderConfirmationEmails(
  payload: OrderEmailPayload
): Promise<{ sent: boolean; skippedReason?: string }> {
  if (!isSmtpEnabled()) {
    console.info(
      `[SMTP Scaffold] Email skipped for order ${payload.orderNumber} (SMTP_ENABLED=${process.env.SMTP_ENABLED ?? "false"})`
    );
    return { sent: false, skippedReason: "SMTP_DISABLED" };
  }

  const transporter = createTransporter();
  const from =
    process.env.SMTP_FROM?.trim() || "MYST Skin Care <orders@mystskincare.com>";
  const { logoSrc, attachments } = getEmailLogoConfig();
  const { storeConfig } = await getLiveStoreSettings();

  const customerMsg = buildCustomerOrderEmail(
    {
      ...payload,
      currency: storeConfig.currency,
      paymentAccounts: storeConfig.paymentAccounts,
    },
    logoSrc
  );
  await transporter.sendMail({
    from,
    to: payload.email,
    subject: customerMsg.subject,
    text: customerMsg.text,
    html: customerMsg.html,
    attachments,
  });

  if (process.env.ADMIN_NOTIFY_EMAIL?.trim()) {
    const adminMsg = buildAdminOrderAlertEmail(payload, logoSrc);
    await transporter.sendMail({
      from,
      to: process.env.ADMIN_NOTIFY_EMAIL.trim(),
      subject: adminMsg.subject,
      text: adminMsg.text,
      html: adminMsg.html,
      attachments,
    });
  }

  return { sent: true };
}

export async function sendOrderStatusUpdateEmail(
  payload: OrderEmailPayload & { status: string }
): Promise<{ sent: boolean; skippedReason?: string }> {
  if (!isSmtpEnabled()) {
    console.info(
      `[SMTP Scaffold] Status email (${payload.status}) skipped for order ${payload.orderNumber}`
    );
    return { sent: false, skippedReason: "SMTP_DISABLED" };
  }

  const transporter = createTransporter();
  const from =
    process.env.SMTP_FROM?.trim() || "MYST Skin Care <orders@mystskincare.com>";
  const { logoSrc, attachments } = getEmailLogoConfig();

  const msg = buildOrderStatusEmail(payload, logoSrc);
  await transporter.sendMail({
    from,
    to: payload.email,
    subject: msg.subject,
    text: msg.text,
    html: msg.html,
    attachments,
  });

  return { sent: true };
}

export async function sendSubscriberWelcomeEmail(
  email: string
): Promise<{ sent: boolean; skippedReason?: string }> {
  if (!isSmtpEnabled()) {
    console.info(`[SMTP Scaffold] Welcome email skipped for ${email}`);
    return { sent: false, skippedReason: "SMTP_DISABLED" };
  }

  const transporter = createTransporter();
  const from =
    process.env.SMTP_FROM?.trim() || "MYST Skin Care <orders@mystskincare.com>";
  const { logoSrc, attachments } = getEmailLogoConfig();

  const msg = buildNewsletterWelcomeEmail(email, logoSrc);
  await transporter.sendMail({
    from,
    to: email,
    subject: msg.subject,
    text: msg.text,
    html: msg.html,
    attachments,
  });

  return { sent: true };
}

export async function renderEmailTemplatePreview(
  kind: EmailPreviewKind,
  statusOverride?: string
) {
  const previewLogo = process.env.STORE_LOGO_URL?.trim() || "/images/logo.png";
  const normalizedStatus = (statusOverride || "CONFIRMED").trim().toUpperCase();
  const { storeConfig } = await getLiveStoreSettings();
  const sampleOrder: OrderEmailPayload = {
    orderNumber: "MYST-482910",
    customerName: "Ayesha Khan",
    email: "ayesha@example.com",
    phone: "03001234567",
    address: "House 14, Street 5, Gulberg III",
    city: "Lahore",
    zip: "54660",
    notes: "Online Payment Channel: Bank Transfer (HBL)",
    subtotal: 3650,
    shipping: 0,
    total: 3650,
    paymentMethod: "online",
    senderBank: "JazzCash",
    senderTitle: "Ayesha Khan",
    senderAccount: "03001234567",
    transactionId: "TID-948201",
    currency: storeConfig.currency,
    paymentAccounts: storeConfig.paymentAccounts,
    status: "PENDING",
    items: [
      {
        productName: "Sulfate Free Foaming Facewash",
        productSize: "150 ml",
        unitPrice: 1450,
        quantity: 1,
        lineTotal: 1450,
      },
      {
        productName: "10% Vitamin C & Hyaluronic Acid Serum",
        productSize: "30 ml",
        unitPrice: 2200,
        quantity: 1,
        lineTotal: 2200,
      },
    ],
  };

  switch (kind) {
    case "order-admin":
      return buildAdminOrderAlertEmail(sampleOrder, previewLogo);
    case "status-update":
      return buildOrderStatusEmail(
        { ...sampleOrder, status: normalizedStatus },
        previewLogo
      );
    case "welcome":
      return buildNewsletterWelcomeEmail("ayesha@example.com", previewLogo);
    case "order-customer":
    default:
      return buildCustomerOrderEmail(sampleOrder, previewLogo);
  }
}
