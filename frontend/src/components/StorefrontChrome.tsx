"use client";

import { usePathname } from "next/navigation";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { Header } from "@/components/Header";
import { ShopDrawer } from "@/components/ShopDrawer";
import { Footer } from "@/components/Footer";
import { Toast } from "@/components/Toast";

export function StorefrontChrome({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    return (
      <>
        {children}
        <Toast />
      </>
    );
  }

  return (
    <>
      <AnnouncementBar />
      <Header />
      <ShopDrawer />
      <main id="app">{children}</main>
      <Footer />
      <Toast />
    </>
  );
}
