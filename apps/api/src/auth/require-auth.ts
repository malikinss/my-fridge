import { createMiddleware } from "hono/factory";
import { errorResponse } from "../lib/http";
import { createAuth, type Auth } from "./auth";

type SignedIn = Auth["$Infer"]["Session"];

// What every route behind requireAuth has: the env bindings
// plus the signed-in user and session, read with c.get("user").
export type AuthEnv = {
  Bindings: CloudflareBindings;
  Variables: {
    user: SignedIn["user"];
    session: SignedIn["session"];
  };
};

// The guard at the door: without a valid session cookie the request
// stops here with 401 and never reaches the route.
export const requireAuth = createMiddleware<AuthEnv>(async (c, next) => {
  const signedIn = await createAuth(c.env).api.getSession({
    headers: c.req.raw.headers,
  });
  if (!signedIn) {
    return errorResponse(c, 401, "Not signed in");
  }
  // Save the user for the route, so it does not ask the database again.
  c.set("user", signedIn.user);
  c.set("session", signedIn.session);
  await next();
});
