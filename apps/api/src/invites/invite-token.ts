// 32 random bytes = 256 bits, about 10^77 possible tokens.
// Guessing one is hopeless, even at a billion tries a second.
const TOKEN_BYTES = 32;

// A new invite token: random bytes written as base64url,
// the base64 variant that is safe inside a link (no "+", "/" or "=").
export function createInviteToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(TOKEN_BYTES));
  const base64 = btoa(String.fromCharCode(...bytes));
  return base64.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

// The SHA-256 hash of a token, as 64 hex characters.
// The database keeps only this. The same token always gives the same
// hash, but from the hash nobody can get the token back.
export async function hashInviteToken(token: string): Promise<string> {
  const data = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}
