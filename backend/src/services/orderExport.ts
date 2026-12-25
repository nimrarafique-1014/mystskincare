import * as ExcelJSModule from "exceljs";
import type { Order, OrderItem, Prisma } from "@prisma/client";
import { serializeOrder } from "../lib/serialize.js";

const ExcelJS =
  (ExcelJSModule as unknown as { default?: typeof ExcelJSModule }).default ??
  ExcelJSModule;

export type SerializedAdminOrder = ReturnType<typeof serializeOrder>;

export interface OrderFilterCriteria {
  status: string;
  pay: string;
  paid: string;
  city: string;
  from: string;
  to: string;
  fromIso: string;
  toIso: string;
  q: string;
}

export interface OrderFilterSummary {
  totalOrders: number;
  totalAmount: number;
  subtotalAmount: number;
  shippingAmount: number;
  paidCount: number;
  unpaidCount: number;
  codCount: number;
  onlineCount: number;
}

const VALID_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PAID_ONLINE_STATUSES = [
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
];

function strQuery(val: unknown): string {
  return typeof val === "string" ? val.trim() : "";
}

function parseBoundaryDate(
  isoStr: string,
  dateStr: string,
  endOfDay: boolean
): Date | null {
  if (isoStr) {
    const d = new Date(isoStr);
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (dateStr && VALID_DATE_RE.test(dateStr)) {
    const d = new Date(
      endOfDay ? `${dateStr}T23:59:59.999Z` : `${dateStr}T00:00:00.000Z`
    );
    if (!Number.isNaN(d.getTime())) return d;
  }
  return null;
}

export function parseOrderFilters(
  query: Record<string, unknown>,
  allowedStatuses: Set<string>
): OrderFilterCriteria {
  const rawStatus = strQuery(query.status).toUpperCase();
  const status =
    rawStatus && rawStatus !== "ALL" && allowedStatuses.has(rawStatus)
      ? rawStatus
      : "ALL";

  const rawPay = strQuery(query.pay).toLowerCase();
  const pay = rawPay === "cod" || rawPay === "online" ? rawPay : "ALL";

  const rawPaid = strQuery(query.paid).toLowerCase();
  const paid = rawPaid === "paid" || rawPaid === "unpaid" ? rawPaid : "ALL";

  const rawCity = strQuery(query.city);
  const city = rawCity && rawCity.toUpperCase() !== "ALL" ? rawCity : "ALL";

  const from = strQuery(query.from);
  const to = strQuery(query.to);
  const fromIso = strQuery(query.fromIso);
  const toIso = strQuery(query.toIso);
  const q = strQuery(query.q);

  return { status, pay, paid, city, from, to, fromIso, toIso, q };
}

export function buildOrderWhereClause(
  filters: OrderFilterCriteria
): Prisma.OrderWhereInput {
  const andConditions: Prisma.OrderWhereInput[] = [];

  if (filters.status !== "ALL") {
    andConditions.push({ status: filters.status });
  }
  if (filters.pay !== "ALL") {
    andConditions.push({ paymentMethod: filters.pay });
  }
  if (filters.paid === "paid") {
    andConditions.push({
      OR: [
        { paymentMethod: "online", status: { in: PAID_ONLINE_STATUSES } },
        { paymentMethod: "cod", status: "DELIVERED" },
      ],
    });
  } else if (filters.paid === "unpaid") {
    andConditions.push({
      NOT: {
        OR: [
          { paymentMethod: "online", status: { in: PAID_ONLINE_STATUSES } },
          { paymentMethod: "cod", status: "DELIVERED" },
        ],
      },
    });
  }
  if (filters.city !== "ALL") {
    andConditions.push({
      city: { equals: filters.city, mode: "insensitive" },
    });
  }

  const fromBound = parseBoundaryDate(filters.fromIso, filters.from, false);
  const toBound = parseBoundaryDate(filters.toIso, filters.to, true);
  if (fromBound || toBound) {
    andConditions.push({
      createdAt: {
        ...(fromBound ? { gte: fromBound } : {}),
        ...(toBound ? { lte: toBound } : {}),
      },
    });
  }

  if (filters.q) {
    andConditions.push({
      OR: [
        { orderNumber: { contains: filters.q, mode: "insensitive" } },
        { customerName: { contains: filters.q, mode: "insensitive" } },
        { email: { contains: filters.q, mode: "insensitive" } },
        { phone: { contains: filters.q, mode: "insensitive" } },
        { city: { contains: filters.q, mode: "insensitive" } },
        { transactionId: { contains: filters.q, mode: "insensitive" } },
        { senderBank: { contains: filters.q, mode: "insensitive" } },
        { senderTitle: { contains: filters.q, mode: "insensitive" } },
      ],
    });
  }

  return andConditions.length ? { AND: andConditions } : {};
}

export function extractUniqueCities(cityRows: { city: string }[]): string[] {
  const cityMap = new Map<string, string>();
  for (const row of cityRows) {
    const clean = row.city.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!cityMap.has(key)) cityMap.set(key, clean);
  }
  return Array.from(cityMap.values()).sort((a, b) => a.localeCompare(b));
}

export function summarizeSerializedOrders(
  orders: SerializedAdminOrder[]
): OrderFilterSummary {
  return orders.reduce<OrderFilterSummary>(
    (acc, o) => {
      acc.totalOrders += 1;
      acc.totalAmount += o.total;
      acc.subtotalAmount += o.subtotal;
      acc.shippingAmount += o.shipping;
      if (o.isPaid) acc.paidCount += 1;
      else acc.unpaidCount += 1;
      if (o.pay === "online") acc.onlineCount += 1;
      else acc.codCount += 1;
      return acc;
    },
    {
      totalOrders: 0,
      totalAmount: 0,
      subtotalAmount: 0,
      shippingAmount: 0,
      paidCount: 0,
      unpaidCount: 0,
      codCount: 0,
      onlineCount: 0,
    }
  );
}

export function serializeAndSummarizeOrders(
  rows: (Order & { items: OrderItem[] })[]
): {
  orders: SerializedAdminOrder[];
  summary: OrderFilterSummary;
} {
  const orders = rows.map(serializeOrder);
  return { orders, summary: summarizeSerializedOrders(orders) };
}

function sanitizeSegment(val: string): string {
  return val
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

export function buildExportFilename(filters: OrderFilterCriteria): string {
  const parts = ["MYST-Orders"];
  if (filters.pay !== "ALL") parts.push(sanitizeSegment(filters.pay));
  if (filters.paid !== "ALL") parts.push(sanitizeSegment(filters.paid));
  if (filters.status !== "ALL") parts.push(sanitizeSegment(filters.status));
  if (filters.city !== "ALL") parts.push(sanitizeSegment(filters.city));
  if (filters.from && filters.to) {
    parts.push(`${filters.from}_to_${filters.to}`);
  } else if (filters.from) {
    parts.push(`from-${filters.from}`);
  } else if (filters.to) {
    parts.push(`to-${filters.to}`);
  }
  if (parts.length === 1) parts.push("all");
  return `${parts.join("_")}.xlsx`;
}

function formatExcelDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Karachi",
  });
}

function safeExcelText(raw: string | undefined | null): string {
  const str = String(raw ?? "").trim();
  if (!str) return "";
  if (/^[=@\t\r]/.test(str) || (/^[+-]/.test(str) && !/^\+\d[\d\s-]*$/.test(str))) {
    return `'${str}`;
  }
  return str;
}

function countWrappedLines(text: string, colWidth: number): number {
  if (!text) return 1;
  const usable = Math.max(10, colWidth - 3);
  return text.split("\n").reduce((total, line) => {
    return total + Math.max(1, Math.ceil(line.length / usable));
  }, 0);
}

function buildActiveFilterDescription(filters: OrderFilterCriteria): string {
  const tags: string[] = [];
  if (filters.status !== "ALL") tags.push(`Status: ${filters.status}`);
  if (filters.pay !== "ALL") {
    tags.push(
      filters.pay === "online" ? "Method: Online Transfer" : "Method: COD"
    );
  }
  if (filters.paid !== "ALL") {
    tags.push(filters.paid === "paid" ? "Payment: Paid" : "Payment: Unpaid");
  }
  if (filters.city !== "ALL") tags.push(`City: ${filters.city}`);
  if (filters.from || filters.to) {
    tags.push(`Dates: ${filters.from || "Start"} to ${filters.to || "Today"}`);
  }
  if (filters.q) tags.push(`Search: "${filters.q}"`);
  return tags.length ? tags.join(" · ") : "All Orders";
}

const THIN_CELL_BORDER = {
  top: { style: "thin" as const, color: { argb: "FFE4DDD0" } },
  left: { style: "thin" as const, color: { argb: "FFE4DDD0" } },
  bottom: { style: "thin" as const, color: { argb: "FFE4DDD0" } },
  right: { style: "thin" as const, color: { argb: "FFE4DDD0" } },
};

const COLUMNS = [
  { header: "Order #", key: "orderNumber", width: 15 },
  { header: "Order Date & Time", key: "createdAt", width: 22 },
  { header: "Order Status", key: "status", width: 14 },
  { header: "Payment Method", key: "paymentMethod", width: 17 },
  { header: "Payment Status", key: "paidStatus", width: 15 },
  { header: "Receipt", key: "receiptStatus", width: 13 },
  { header: "Sender Bank", key: "senderBank", width: 16 },
  { header: "Sender Title", key: "senderTitle", width: 20 },
  { header: "Sender Account #", key: "senderAccount", width: 22 },
  { header: "Transaction ID", key: "transactionId", width: 20 },
  { header: "Customer Name", key: "customerName", width: 22 },
  { header: "Email", key: "email", width: 28 },
  { header: "Phone", key: "phone", width: 17 },
  { header: "Address", key: "address", width: 34 },
  { header: "City", key: "city", width: 15 },
  { header: "Postal Code", key: "zip", width: 13 },
  { header: "Items Ordered", key: "itemsText", width: 44 },
  { header: "Total Qty", key: "qty", width: 11 },
  { header: "Subtotal (PKR)", key: "subtotal", width: 16 },
  { header: "Shipping (PKR)", key: "shipping", width: 16 },
  { header: "Total (PKR)", key: "total", width: 16 },
  { header: "Notes", key: "notes", width: 26 },
  { header: "Receipt URL", key: "receiptUrl", width: 40 },
] as const;

export async function buildOrdersExcelBuffer(
  orders: SerializedAdminOrder[],
  filters: OrderFilterCriteria,
  summary: OrderFilterSummary
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "MYST Skin Care Admin";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Orders", {
    views: [{ state: "frozen", ySplit: 4, showGridLines: true }],
    pageSetup: {
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      paperSize: 9,
    },
  });

  sheet.columns = COLUMNS.map((c) => ({ key: c.key, width: c.width }));

  // Row 1: Branded Report Title Banner
  const titleRow = sheet.getRow(1);
  titleRow.height = 34;
  titleRow.getCell(1).value = "MYST SKIN CARE — ORDERS REPORT";
  sheet.mergeCells("A1:W1");
  titleRow.getCell(1).font = {
    bold: true,
    size: 14,
    color: { argb: "FFFAF8F4" },
  };
  titleRow.getCell(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF2B2926" },
  };
  titleRow.getCell(1).alignment = {
    vertical: "middle",
    horizontal: "left",
    indent: 1,
  };

  // Row 2: Filter & Export Metadata Subtitle
  const metaRow = sheet.getRow(2);
  metaRow.height = 24;
  metaRow.getCell(1).value = `Exported: ${formatExcelDate(new Date().toISOString())} (PKT)   |   Filters: ${buildActiveFilterDescription(filters)}   |   Matching Orders: ${summary.totalOrders}   |   Total: PKR ${Math.round(summary.totalAmount).toLocaleString("en-US")}`;
  sheet.mergeCells("A2:W2");
  metaRow.getCell(1).font = {
    size: 10,
    color: { argb: "FF4A453E" },
  };
  metaRow.getCell(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFF4EFE6" },
  };
  metaRow.getCell(1).alignment = {
    vertical: "middle",
    horizontal: "left",
    indent: 1,
  };
  metaRow.getCell(1).border = {
    bottom: { style: "thin", color: { argb: "FFD9D1C3" } },
  };

  // Row 3: Clean spacer
  sheet.getRow(3).height = 8;

  // Row 4: Frozen Column Headers
  const headerRow = sheet.getRow(4);
  headerRow.height = 28;
  COLUMNS.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { bold: true, size: 10.5, color: { argb: "FFFAF8F4" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF3A3732" },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal:
        idx === 17 || idx === 18 || idx === 19 || idx === 20
          ? "right"
          : idx === 2 || idx === 3 || idx === 4 || idx === 5
            ? "center"
            : "left",
    };
    cell.border = {
      top: { style: "thin", color: { argb: "FF2B2926" } },
      bottom: { style: "medium", color: { argb: "FFC8BFA9" } },
      right: { style: "thin", color: { argb: "FF4E4A43" } },
    };
  });

  const textColKeys = [
    "senderAccount",
    "transactionId",
    "phone",
    "zip",
  ] as const;
  for (const key of textColKeys) {
    sheet.getColumn(key).numFmt = "@";
  }

  for (const key of ["qty", "subtotal", "shipping", "total"] as const) {
    sheet.getColumn(key).numFmt = "#,##0";
  }

  let totalQty = 0;

  orders.forEach((o, index) => {
    const qty = o.items.reduce((sum, item) => sum + item.q, 0);
    totalQty += qty;

    const itemsText = o.items
      .map(
        (i) =>
          `• ${safeExcelText(i.name)}${i.size ? ` (${safeExcelText(i.size)})` : ""} × ${i.q}`
      )
      .join("\n");

    const addressText = safeExcelText(o.address);
    const notesText = safeExcelText(o.notes);
    const receiptText = o.receiptUrl ? String(o.receiptUrl) : "";

    const row = sheet.addRow({
      orderNumber: safeExcelText(o.orderNumber),
      createdAt: formatExcelDate(o.createdAt),
      status: o.status,
      paymentMethod: o.pay === "online" ? "Online Transfer" : "COD",
      paidStatus: o.isPaid ? "Paid" : "Unpaid",
      receiptStatus: o.receiptUrl ? "Attached" : "None",
      senderBank: safeExcelText(o.senderBank),
      senderTitle: safeExcelText(o.senderTitle),
      senderAccount: safeExcelText(o.senderAccount),
      transactionId: safeExcelText(o.transactionId),
      customerName: safeExcelText(o.name),
      email: safeExcelText(o.email),
      phone: safeExcelText(o.phone),
      address: addressText,
      city: safeExcelText(o.city),
      zip: safeExcelText(o.zip),
      itemsText,
      qty,
      subtotal: Math.round(o.subtotal),
      shipping: Math.round(o.shipping),
      total: Math.round(o.total),
      notes: notesText,
      receiptUrl: receiptText,
    });

    const maxLines = Math.max(
      1,
      countWrappedLines(itemsText, 44),
      countWrappedLines(addressText, 34),
      countWrappedLines(notesText, 26),
      countWrappedLines(receiptText, 40)
    );
    row.height = Math.max(24, Math.min(220, maxLines * 16 + 10));

    const zebra = index % 2 === 1;
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.border = THIN_CELL_BORDER;
      cell.font = { size: 10, color: { argb: "FF1F1D1A" } };
      if (zebra) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFFAF8F4" },
        };
      }
      if (colNumber >= 18 && colNumber <= 21) {
        cell.alignment = { vertical: "middle", horizontal: "right" };
      } else if (colNumber >= 3 && colNumber <= 6) {
        cell.alignment = { vertical: "middle", horizontal: "center" };
      } else {
        cell.alignment = {
          vertical: "middle",
          horizontal: "left",
          wrapText: true,
        };
      }
    });

    row.getCell("orderNumber").font = {
      bold: true,
      size: 10,
      color: { argb: "FF1F1D1A" },
    };
    const paidCell = row.getCell("paidStatus");
    paidCell.font = {
      bold: true,
      size: 10,
      color: { argb: o.isPaid ? "FF1F5E34" : "FF8F5613" },
    };
  });

  const firstDataRow = 5;
  const lastDataRow = firstDataRow + Math.max(0, orders.length - 1);
  const hasRows = orders.length > 0;

  const totalsRow = sheet.addRow({
    orderNumber: "TOTAL",
    createdAt: `${summary.totalOrders} order(s)`,
    qty: hasRows
      ? { formula: `SUM(R${firstDataRow}:R${lastDataRow})`, result: totalQty }
      : 0,
    subtotal: hasRows
      ? {
          formula: `SUM(S${firstDataRow}:S${lastDataRow})`,
          result: Math.round(summary.subtotalAmount),
        }
      : 0,
    shipping: hasRows
      ? {
          formula: `SUM(T${firstDataRow}:T${lastDataRow})`,
          result: Math.round(summary.shippingAmount),
        }
      : 0,
    total: hasRows
      ? {
          formula: `SUM(U${firstDataRow}:U${lastDataRow})`,
          result: Math.round(summary.totalAmount),
        }
      : 0,
  });
  totalsRow.height = 26;
  totalsRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    cell.font = { bold: true, size: 10.5, color: { argb: "FF1F1D1A" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF2EDE3" },
    };
    cell.border = {
      top: { style: "thin", color: { argb: "FFC8BFA9" } },
      bottom: { style: "double", color: { argb: "FF2F2D29" } },
      left: { style: "thin", color: { argb: "FFE4DDD0" } },
      right: { style: "thin", color: { argb: "FFE4DDD0" } },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: colNumber >= 18 && colNumber <= 21 ? "right" : "left",
    };
  });

  sheet.autoFilter = {
    from: "A4",
    to: `W${Math.max(4, 4 + orders.length)}`,
  };

  // Sheet 2: Filter Summary
  const summarySheet = workbook.addWorksheet("Filter Summary", {
    views: [{ showGridLines: true }],
    pageSetup: {
      orientation: "portrait",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      paperSize: 9,
    },
  });
  summarySheet.columns = [
    { key: "label", width: 30 },
    { key: "value", width: 46 },
  ];

  const sTitle = summarySheet.getRow(1);
  sTitle.height = 30;
  sTitle.getCell(1).value = "MYST SKIN CARE — FILTER SUMMARY";
  summarySheet.mergeCells("A1:B1");
  sTitle.getCell(1).font = { bold: true, size: 12.5, color: { argb: "FFFAF8F4" } };
  sTitle.getCell(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF2B2926" },
  };
  sTitle.getCell(1).alignment = { vertical: "middle", indent: 1 };

  const sHeader = summarySheet.getRow(2);
  sHeader.height = 24;
  sHeader.getCell(1).value = "Report Detail";
  sHeader.getCell(2).value = "Value";
  sHeader.eachCell((cell) => {
    cell.font = { bold: true, size: 10.5, color: { argb: "FF2F2D29" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF4EFE6" },
    };
    cell.border = THIN_CELL_BORDER;
    cell.alignment = { vertical: "middle", indent: 1 };
  });

  const summaryRows: [string, string | number][] = [
    ["Store", "MYST Skin Care"],
    ["Exported At (PKT)", formatExcelDate(new Date().toISOString())],
    [
      "Filter — Order Status",
      filters.status === "ALL" ? "All Statuses" : filters.status,
    ],
    [
      "Filter — Payment Method",
      filters.pay === "cod"
        ? "COD (Cash on Delivery)"
        : filters.pay === "online"
          ? "Online Transfer (Receipt)"
          : "All Methods",
    ],
    [
      "Filter — Payment Status",
      filters.paid === "paid"
        ? "Paid"
        : filters.paid === "unpaid"
          ? "Unpaid"
          : "All",
    ],
    ["Filter — City", filters.city === "ALL" ? "All Cities" : filters.city],
    ["Filter — From Date", filters.from || "Any"],
    ["Filter — To Date", filters.to || "Any"],
    ["Filter — Search Query", filters.q ? safeExcelText(filters.q) : "None"],
    ["Matching Orders", summary.totalOrders],
    ["Paid Orders", summary.paidCount],
    ["Unpaid Orders", summary.unpaidCount],
    ["COD Orders", summary.codCount],
    ["Online Transfer Orders", summary.onlineCount],
    ["Subtotal Total (PKR)", Math.round(summary.subtotalAmount)],
    ["Shipping Total (PKR)", Math.round(summary.shippingAmount)],
    ["Grand Total Revenue (PKR)", Math.round(summary.totalAmount)],
  ];

  summaryRows.forEach(([label, value], i) => {
    const r = summarySheet.addRow({ label, value });
    r.height = 22;
    r.getCell(1).font = { bold: true, size: 10, color: { argb: "FF3E3A33" } };
    r.getCell(2).font = {
      bold: label === "Grand Total Revenue (PKR)",
      size: 10,
      color: { argb: "FF1F1D1A" },
    };
    r.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.border = THIN_CELL_BORDER;
      if (i % 2 === 1) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFFAF8F4" },
        };
      }
      cell.alignment = {
        vertical: "middle",
        horizontal:
          colNumber === 2 && typeof value === "number" ? "right" : "left",
        indent: colNumber === 1 ? 1 : 0,
      };
    });
    if (typeof value === "number") {
      r.getCell(2).numFmt = "#,##0";
    }
  });

  const out = await workbook.xlsx.writeBuffer();
  return Buffer.from(out);
}
