import { Router } from "express";
import { createRateLimiter } from "../lib/rateLimit.js";
import { prisma } from "../lib/prisma.js";
import {
  clearSessionCookie,
  hashPassword,
  requireAdmin,
  SESSION_COOKIE_NAME,
  setSessionCookie,
  signSessionToken,
  timingSafeEqualStrings,
  verifyPassword,
  verifySessionToken,
  type AuthenticatedRequest,
} from "../lib/auth.js";

export const authRouter = Router();

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many login attempts. Please wait 15 minutes and try again." },
});

authRouter.post("/login", loginLimiter, async (req, res) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
    const envPassword = process.env.ADMIN_PASSWORD ?? "";
    const envName = process.env.ADMIN_NAME?.trim() || "MYST Admin";
    const matchesEnvCreds =
      Boolean(envEmail) &&
      Boolean(envPassword) &&
      email === envEmail &&
      timingSafeEqualStrings(password, envPassword);

    let admin = await prisma.adminUser.findUnique({ where: { email } });

    if (matchesEnvCreds) {
      if (!admin) {
        admin = await prisma.adminUser.create({
          data: {
            email: envEmail,
            name: envName,
            passwordHash: hashPassword(envPassword),
            role: "ADMIN",
          },
        });
      } else if (!verifyPassword(password, admin.passwordHash)) {
        admin = await prisma.adminUser.update({
          where: { id: admin.id },
          data: {
            name: envName,
            passwordHash: hashPassword(envPassword),
          },
        });
      }
    }

    if (!admin || (!matchesEnvCreds && !verifyPassword(password, admin.passwordHash))) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    await prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    const token = signSessionToken({
      id: admin.id,
      email: admin.email,
      role: admin.role,
    });
    setSessionCookie(res, token);

    res.json({
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    });
  } catch (err) {
    console.error("POST /auth/login error:", err);
    res.status(500).json({ error: "Login failed" });
  }
});

authRouter.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

authRouter.get("/me", async (req, res) => {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const payload = verifySessionToken(token);
    if (!payload) {
      res.status(401).json({ authenticated: false });
      return;
    }

    const admin = await prisma.adminUser.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, role: true, lastLoginAt: true },
    });

    if (!admin || admin.email !== payload.email) {
      clearSessionCookie(res);
      res.status(401).json({ authenticated: false });
      return;
    }

    res.json({ authenticated: true, admin });
  } catch (err) {
    console.error("GET /auth/me error:", err);
    res.status(500).json({ error: "Session check failed" });
  }
});

authRouter.post("/change-password", requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const currentPassword =
      typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
    const newPassword =
      typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

    if (!currentPassword || newPassword.length < 10) {
      res.status(400).json({
        error: "Current password is required and new password must be at least 10 characters",
      });
      return;
    }

    const admin = await prisma.adminUser.findUnique({
      where: { id: req.admin!.id },
    });

    if (!admin || !verifyPassword(currentPassword, admin.passwordHash)) {
      res.status(401).json({ error: "Current password is incorrect" });
      return;
    }

    await prisma.adminUser.update({
      where: { id: admin.id },
      data: { passwordHash: hashPassword(newPassword) },
    });

    res.json({ ok: true, message: "Password updated successfully" });
  } catch (err) {
    console.error("POST /auth/change-password error:", err);
    res.status(500).json({ error: "Failed to update password" });
  }
});
