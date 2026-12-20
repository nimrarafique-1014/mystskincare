"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { AdminUser } from "@/types";
import { getAdminSession, logoutAdmin } from "@/lib/api";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/subscribers", label: "Subscribers" },
  { href: "/admin/settings", label: "Security & Settings" },
];

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        const res = await getAdminSession();
        if (active && res.authenticated) {
          setAdmin(res.admin);
          setChecking(false);
        } else if (active) {
          router.replace("/admin/login");
        }
      } catch {
        if (active) router.replace("/admin/login");
      }
    }
    void verify();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  async function handleLogout() {
    try {
      await logoutAdmin();
    } finally {
      router.replace("/admin/login");
    }
  }

  if (checking || !admin) {
    return (
      <div className="adm-login-page">
        <div className="adm-login-card" style={{ textAlign: "center" }}>
          <img
            src="/images/logo.png"
            alt="MYST"
            style={{ height: 42, margin: "0 auto 14px" }}
          />
          <p style={{ color: "var(--mut)", fontSize: 14 }}>
            Verifying admin session...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="adm-shell">
      <aside className={mobileOpen ? "adm-sidebar open" : "adm-sidebar"}>
        <div className="adm-brand">
          <Link className="adm-brand-logo" href="/admin">
            <img src="/images/logo.png" alt="MYST" />
            <span>Admin</span>
          </Link>
          <button
            type="button"
            className="adm-close-mob"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
          >
            ×
          </button>
        </div>

        <nav className="adm-nav" aria-label="Admin navigation">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={pathname === item.href ? "on" : undefined}
            >
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="adm-side-foot">
          <div className="adm-user-meta">
            <b>{admin.name}</b>
            <small>{admin.email}</small>
          </div>
          <div className="adm-side-actions">
            <Link href="/" target="_blank" className="adm-side-btn">
              Live Store
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="adm-side-btn"
            >
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-mob-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              ☰
            </button>
            <div>
              <h1>{title}</h1>
              {subtitle ? <p>{subtitle}</p> : null}
            </div>
          </div>
          {actions ? <div className="adm-actions">{actions}</div> : null}
        </header>

        <div className="adm-content">{children}</div>
      </div>
    </div>
  );
}
