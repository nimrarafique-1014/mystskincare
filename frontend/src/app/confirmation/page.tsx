import { Suspense } from "react";
import type { Metadata } from "next";
import { ConfirmationClient } from "@/components/ConfirmationClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Confirmed",
};

export default function ConfirmationPage() {
  return (
    <Suspense fallback={<div className="w" style={{ minHeight: 360 }} />}>
      <ConfirmationClient />
    </Suspense>
  );
}
