import { Hono } from "hono";
import { APP_NAME, type HealthResponse } from "@my-fridge/shared";

const app = new Hono();

app.get("/health", (c) => {
  const body: HealthResponse = { status: "ok", app: APP_NAME };
  return c.json(body);
});

export default app;
