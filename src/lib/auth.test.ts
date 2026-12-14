import { describe, it, expect, beforeAll } from "vitest";
import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
} from "./auth";

beforeAll(() => {
  process.env.JWT_SECRET = "test-secret-key-for-vitest-32-chars";
});

describe("auth helpers", () => {
  it("hashes a password and verifies the right one", async () => {
    const hash = await hashPassword("mypassword123");

    expect(hash).not.toBe("mypassword123");
    expect(await verifyPassword("mypassword123", hash)).toBe(true);

    // TODO: Check that verifyPassword("wrongpassword", hash) is false
    expect(await verifyPassword("wrongpassword", hash)).toBe(false); // <-- change true to false
  });

  it("creates and verifies a session JWT", async () => {
    const token = await createSessionToken({ userId: 7, email: "ada@example.com" });
    const payload = await verifySessionToken(token);

    expect(payload?.userId).toBe(7);
    expect(payload?.email).toBe("ada@example.com");
  });

  it("returns null for an invalid token", async () => {
    const payload = await verifySessionToken("not.a.valid.token");
    expect(payload).toBeNull();
  });
});