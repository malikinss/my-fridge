import { describe, expect, it } from "vitest";
import { postgresErrorCode } from "./postgres";

describe("postgresErrorCode", () => {
  it("reads the code from error.cause", () => {
    const error = new Error("Query failed", { cause: { code: "23503" } });

    expect(postgresErrorCode(error)).toBe("23503");
  });

  it("returns undefined when there is no cause", () => {
    expect(postgresErrorCode(new Error("Boom"))).toBeUndefined();
  });

  it("returns undefined for something that is not an Error", () => {
    expect(postgresErrorCode("just a string")).toBeUndefined();
  });
});
