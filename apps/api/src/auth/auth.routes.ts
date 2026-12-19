import { Hono } from "hono";
import { createAuth } from "./auth";
import { requireAuth } from "./require-auth";

export const authRoutes = new Hono<{ Bindings: CloudflareBindings }>();

// Better Auth handles everything under /api/auth/*:
// sign-up, sign-in, sign-out, get-session and so on.
authRoutes.on(["GET", "POST"], "/api/auth/*", (c) =>
  createAuth(c.env).handler(c.req.raw),
);

// Who am I? requireAuth already checked the session cookie (or answered 401),
// so here the user is always there.
authRoutes.get("/me", requireAuth, (c) => c.json({ user: c.get("user") }));
