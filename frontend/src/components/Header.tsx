"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/context/CartContext";

export function Header() {
  const pathname = usePathname();
  const {
    totalCount,
    toggleDrawer,
    mobileMenuOpen,
    toggleMobileMenu,
    closeMobileMenu,
    openShopDrawer,
  } = useCart();

  return (
    <header>
      <div className="w nav">
        <ul>
          <li>
            <Link href="/" className={pathname === "/" ? "on" : undefined}>
              Home
            </Link>
          </li>
          <li>
            <button type="button" className="l" onClick={toggleDrawer}>
              Shop
            </button>
          </li>
          <li>
            <Link
              href="/about"
              className={pathname === "/about" ? "on" : undefined}
            >
              About
            </Link>
          </li>
        </ul>

        <Link className="logo" href="/">
          <img src="/images/logo.png" alt="Myst Skin Care" />
        </Link>

        <div className="right">
          <Link className="bag" href="/cart">
            <span>Bag</span>
            <b id="cn">{totalCount}</b>
          </Link>
          <button
            type="button"
            className="bur"
            onClick={toggleMobileMenu}
            aria-label="Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? "×" : "☰"}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <div
          className="mob-backdrop"
          onClick={closeMobileMenu}
          aria-hidden="true"
        />
      ) : null}

      <nav
        className={mobileMenuOpen ? "mob-menu on" : "mob-menu"}
        aria-label="Mobile navigation"
        aria-hidden={!mobileMenuOpen}
      >
        <Link
          href="/"
          className={pathname === "/" ? "on" : undefined}
          onClick={closeMobileMenu}
        >
          Home
        </Link>
        <button
          type="button"
          className="mob-shop-btn"
          onClick={openShopDrawer}
          onMouseEnter={openShopDrawer}
        >
          <span>Shop</span>
          <small aria-hidden="true">Categories →</small>
        </button>
        <Link
          href="/about"
          className={pathname === "/about" ? "on" : undefined}
          onClick={closeMobileMenu}
        >
          About
        </Link>
      </nav>
    </header>
  );
}
