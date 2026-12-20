"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { subscribeNewsletter } from "@/lib/api";

export function Footer() {
  const { showToast } = useCart();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubscribe(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await subscribeNewsletter(email.trim());
      showToast(res.message);
      setEmail("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Unable to subscribe");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div id="ft">
      <section className="nl">
        <h2>A little love for your skin</h2>
        <p>Join our community for calm skincare notes and new releases.</p>
        <form id="nf" onSubmit={handleSubscribe}>
          <label className="sr-only" htmlFor="nl-email">
            Email address
          </label>
          <input
            id="nl-email"
            type="email"
            required
            placeholder="Your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
          />
          <button type="submit" disabled={submitting}>
            {submitting ? "Saving..." : "Subscribe"}
          </button>
        </form>
      </section>

      <footer>
        <div className="w">
          <div className="ft">
            <div>
              <img src="/images/logo.png" alt="Myst" />
              <p>Beauty begins with mindful care.</p>
            </div>
            <ul>
              <li>
                <Link href="/">Home</Link>
              </li>
              <li>
                <Link href="/shop">Shop</Link>
              </li>
              <li>
                <Link href="/about">About</Link>
              </li>
              <li>
                <Link href="/cart">Bag</Link>
              </li>
            </ul>
          </div>
          <div className="cp">© 2026 MYST SKIN CARE. ALL RIGHTS RESERVED.</div>
        </div>
      </footer>
    </div>
  );
}
