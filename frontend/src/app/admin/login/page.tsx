"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getAdminSession, loginAdmin } from "@/lib/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getAdminSession()
      .then((res) => {
        if (res.authenticated) router.replace("/admin");
      })
      .catch(() => {
        // Stay on login page
      });
  }, [router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);
    try {
      await loginAdmin(email.trim(), password);
      router.replace("/admin");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid email or password"
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="adm-login-page">
      <div className="adm-login-card">
        <div className="adm-login-brand">
          <img src="/images/logo.png" alt="MYST Skin Care" />
          <h1>MYST Admin Sign In</h1>
        </div>

        {error ? <div className="adm-error">{error}</div> : null}

        <form onSubmit={handleSubmit} className="adm-form-grid">
          <div className="adm-field full">
            <label htmlFor="adm-email">Admin Email</label>
            <input
              id="adm-email"
              className="adm-input"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="adm-field full">
            <label htmlFor="adm-pw">Password</label>
            <div className="adm-img-row">
              <input
                id="adm-pw"
                className="adm-input"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
              <button
                type="button"
                className="adm-btn o sm"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="full" style={{ marginTop: 8 }}>
            <button
              type="submit"
              className="adm-btn"
              style={{ width: "100%", padding: "13px 18px" }}
              disabled={submitting}
            >
              {submitting ? "Signing In..." : "Sign In to Admin"}
            </button>
          </div>
        </form>

        <p style={{ textAlign: "center", marginTop: 20, fontSize: 13 }}>
          <Link href="/" style={{ color: "var(--mut)", textDecoration: "underline" }}>
            ← Return to Storefront
          </Link>
        </p>
      </div>
    </div>
  );
}
