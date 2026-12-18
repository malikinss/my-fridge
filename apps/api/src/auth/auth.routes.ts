import { Hono } from "hono";
import { errorResponse } from "../lib/http";
import { createAuth } from "./auth";

export const authRoutes = new Hono<{ Bindings: CloudflareBindings }>();

// Better Auth handles everything under /api/auth/*:
// sign-up, sign-in, sign-out, get-session and so on.
authRoutes.on(["GET", "POST"], "/api/auth/*", (c) =>
  createAuth(c.env).handler(c.req.raw),
);

// Who am I? Reads the session cookie and returns the user, or 401.
authRoutes.get("/me", async (c) => {
  const session = await createAuth(c.env).api.getSession({
    headers: c.req.raw.headers,
  });
  if (!session) {
    return errorResponse(c, 401, "Not signed in");
  }
  return c.json({ user: session.user });
});
