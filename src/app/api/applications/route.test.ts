import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET, POST } from "./route";

// Fake getCurrentUser and db so tests never touch Neon PostgreSQL
const mockGetCurrentUser = vi.fn();
const mockAll = vi.fn();
const mockCreate = vi.fn();

vi.mock("@/lib/auth", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}));

vi.mock("@/prisma/db", () => ({
  db: {
    orm: {
      public: {
        JobApplication: {
          where: () => ({
            orderBy: () => ({
              all: () => mockAll(),
            }),
          }),
          create: (data: unknown) => mockCreate(data),
        },
      },
    },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("/api/applications", () => {
  it("GET returns 401 when user is not logged in", async () => {
    mockGetCurrentUser.mockResolvedValue(null);

    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("POST returns 400 when companyName is missing", async () => {
    mockGetCurrentUser.mockResolvedValue({ userId: 1, email: "test@example.com" });

    const req = new Request("http://localhost/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companyName: "", jobTitle: "Engineer" }),
    });

    const res = await POST(req);
    // TODO: Check that res.status is 400
    expect(res.status).toBe(400); // <-- change 200 to 400
  });

  it("POST returns 201 and creates application when valid", async () => {
    mockGetCurrentUser.mockResolvedValue({ userId: 1, email: "test@example.com" });
    mockCreate.mockResolvedValue({ id: 10, companyName: "Stripe", jobTitle: "SWE" });

    const req = new Request("http://localhost/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companyName: "Stripe", jobTitle: "SWE", status: "APPLIED" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    expect(mockCreate).toHaveBeenCalledOnce();
  });
});