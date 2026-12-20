export interface PaymentAccountConfig {
  id: string;
  label: string;
  provider: string;
  title: string;
  account?: string;
  iban?: string;
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export function getSiteUrl(): string {
  const configured = process.env.SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return isProduction()
    ? "https://www.mystskincare.com"
    : "http://localhost:3000";
}

export function getAllowedOrigins(): string[] {
  const raw = process.env.CORS_ORIGINS?.trim();
  if (raw) {
    return raw
      .split(",")
      .map((o) => o.trim().replace(/\/$/, ""))
      .filter(Boolean);
  }
  const siteUrl = getSiteUrl();
  const origins = new Set<string>([siteUrl]);
  try {
    const parsed = new URL(siteUrl);
    if (parsed.hostname.startsWith("www.")) {
      origins.add(`${parsed.protocol}//${parsed.hostname.slice(4)}`);
    } else if (parsed.hostname !== "localhost") {
      origins.add(`${parsed.protocol}//www.${parsed.hostname}`);
    }
  } catch {
    // Ignore malformed fallback URL
  }
  return [...origins];
}

export function isCookieSecure(): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  return getSiteUrl().startsWith("https://");
}

export function getPaymentAccounts(): PaymentAccountConfig[] {
  const accounts: PaymentAccountConfig[] = [];

  const bankName = process.env.BANK_NAME?.trim();
  const bankTitle = process.env.BANK_TITLE?.trim();
  const bankIban = process.env.BANK_IBAN?.trim();
  if (bankName && bankTitle && bankIban) {
    accounts.push({
      id: "bank",
      label: `Bank Transfer (${bankName})`,
      provider: bankName,
      title: bankTitle,
      iban: bankIban,
    });
  }

  const epTitle = process.env.EASYPAISA_TITLE?.trim();
  const epNumber = process.env.EASYPAISA_NUMBER?.trim();
  if (epTitle && epNumber) {
    accounts.push({
      id: "easypaisa",
      label: "Easypaisa",
      provider: "Easypaisa",
      title: epTitle,
      account: epNumber,
    });
  }

  return accounts;
}
