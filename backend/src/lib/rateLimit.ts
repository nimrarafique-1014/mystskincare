import type { RequestHandler } from "express";
import * as rateLimitModule from "express-rate-limit";

export interface RateLimitOptions {
  windowMs: number;
  limit: number;
  standardHeaders?: "draft-6" | "draft-7" | "draft-8" | boolean;
  legacyHeaders?: boolean;
  message?: unknown;
}

type RateLimitFactory = (options: RateLimitOptions) => RequestHandler;

const mod = rateLimitModule as unknown as {
  default?: RateLimitFactory;
  rateLimit?: RateLimitFactory;
};

const resolvedRateLimit: RateLimitFactory =
  typeof (mod as unknown) === "function"
    ? (mod as unknown as RateLimitFactory)
    : (mod.default ?? mod.rateLimit!);

export function createRateLimiter(options: RateLimitOptions): RequestHandler {
  return resolvedRateLimit(options);
}
