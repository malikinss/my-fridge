import { afterEach, describe, expect, it, vi } from "vitest";
import { sendEmail } from "./email";

const email = { to: "sam@example.com", subject: "Hi", text: "Hello" };

function envFor(appEnv: string) {
  return {
    APP_ENV: appEnv,
    EMAIL_FROM: "My Fridge <onboarding@resend.dev>",
    RESEND_API_KEY: "test-key",
  } as CloudflareBindings;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("sendEmail", () => {
  it("only prints the email in development", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const log = vi.spyOn(console, "log").mockImplementation(() => {});

    await sendEmail(envFor("development"), email);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining("sam@example.com"),
    );
  });

  it("sends through Resend on staging", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);

    await sendEmail(envFor("staging"), email);

    expect(fetchMock).toHaveBeenCalledWith("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer test-key",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "My Fridge <onboarding@resend.dev>",
        ...email,
      }),
    });
  });

  it("throws when Resend refuses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("nope", { status: 403 })),
    );

    await expect(sendEmail(envFor("staging"), email)).rejects.toThrow(
      "Resend error 403: nope",
    );
  });
});
