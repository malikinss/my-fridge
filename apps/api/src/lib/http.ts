import type { Context } from "hono";
import type { z } from "zod";
import type { ErrorResponse } from "@my-fridge/shared";

export function validationError(c: Context, error: z.ZodError) {
  const body: ErrorResponse = {
    error: "Invalid request",
    issues: error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })),
  };
  return c.json(body, 400);
}

export function errorResponse(
  c: Context,
  status: 400 | 401 | 404 | 409 | 500,
  message: string,
) {
  const body: ErrorResponse = { error: message };
  return c.json(body, status);
}

export async function readJson(c: Context): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    return undefined;
  }
}
