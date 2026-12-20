import "dotenv/config";
import path from "node:path";
import express from "express";
import cors from "cors";
import * as helmetModule from "helmet";
import cookieParser from "cookie-parser";
import { getAllowedOrigins, getSiteUrl, isProduction } from "./lib/config.js";
import { publicRouter } from "./routes/public.js";
import { authRouter } from "./routes/auth.js";
import { adminRouter } from "./routes/admin.js";

type HelmetFactory = (options?: {
  crossOriginResourcePolicy?: { policy: "same-origin" | "same-site" | "cross-origin" };
}) => express.RequestHandler;

const helmet: HelmetFactory =
  typeof (helmetModule as unknown) === "function"
    ? (helmetModule as unknown as HelmetFactory)
    : (helmetModule as unknown as { default: HelmetFactory }).default;

const app = express();
const PORT = Number(process.env.PORT ?? "4000");

app.set("trust proxy", 1);
app.disable("x-powered-by");

const allowedOrigins = getAllowedOrigins();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
        cb(null, true);
        return;
      }
      cb(new Error("CORS origin not allowed"));
    },
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));

const uploadsPath = path.resolve(process.cwd(), "uploads");
app.use("/uploads", express.static(uploadsPath));

app.use("/api", publicRouter);
app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);

app.use(
  (
    err: Error & { status?: number },
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 400;
    console.error("Unhandled backend error:", err.message);
    if (status >= 500 && isProduction()) {
      res.status(status).json({ error: "Internal server error" });
      return;
    }
    res.status(status).json({ error: err.message || "Request error" });
  }
);

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`MYST Backend API listening on port ${PORT} (site: ${getSiteUrl()})`);
  });
}

export default app;
