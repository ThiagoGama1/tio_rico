import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/lib/auth/session";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn<() => Promise<SessionUser | null>>(),
  isDatabaseConfigured: vi.fn<() => boolean>(),
  getProfileIdForUser: vi.fn<(userId: string) => Promise<string | null>>(),
  demoDisponivel: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  consumirLimite: vi.fn(),
  limiteEsgotado: vi.fn(),
}));

vi.mock("@/lib/security/rate-limit", () => ({
  consumirLimite: mocks.consumirLimite,
  limiteEsgotado: mocks.limiteEsgotado,
  ipDaRequisicao: (headers: Headers) =>
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "desconhecido",
}));

function limite(permitido: boolean) {
  return { permitido, restante: permitido ? 1 : 0, reiniciaEm: new Date() };
}

vi.mock("@/lib/auth", () => ({
  DEMO_PROVIDER_ID: "demo",
  signIn: mocks.signIn,
  signOut: mocks.signOut,
}));

vi.mock("@/lib/auth/session", () => ({
  getSessionUser: mocks.getSessionUser,
}));

vi.mock("@/lib/auth/demo", () => ({
  demoDisponivel: mocks.demoDisponivel,
  chaveDemosPorIp: (ip: string) => `demo-ip:${ip}`,
  MAX_DEMOS_POR_IP: 10,
}));

vi.mock("@/lib/db/prisma", () => ({
  isDatabaseConfigured: mocks.isDatabaseConfigured,
}));

vi.mock("@/lib/profile/repository", () => ({
  getProfileIdForUser: mocks.getProfileIdForUser,
}));

import { DELETE, GET } from "@/app/api/session/route";
import { POST as POST_DEMO } from "@/app/api/session/demo/route";

const USER: SessionUser = { id: "user-1", email: "ana@example.com", name: "Ana" };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.isDatabaseConfigured.mockReturnValue(true);
  mocks.consumirLimite.mockResolvedValue(limite(true));
  mocks.limiteEsgotado.mockResolvedValue(false);
});

describe("GET /api/session", () => {
  it("returns 200 with authenticated: false when logged out", async () => {
    mocks.getSessionUser.mockResolvedValue(null);

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({ authenticated: false, user: null, profileId: null });
  });

  it("returns the session user and their profileId", async () => {
    mocks.getSessionUser.mockResolvedValue(USER);
    mocks.getProfileIdForUser.mockResolvedValue("profile-1");

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(json).toEqual({ authenticated: true, user: USER, profileId: "profile-1" });
  });

  it("returns profileId null for a new user without profile", async () => {
    mocks.getSessionUser.mockResolvedValue(USER);
    mocks.getProfileIdForUser.mockResolvedValue(null);

    const response = await GET();
    const json = await response.json();

    expect(json.profileId).toBeNull();
  });
});

describe("DELETE /api/session", () => {
  it("signs out without redirect", async () => {
    mocks.signOut.mockResolvedValue(undefined);

    const response = await DELETE();

    expect(response.status).toBe(200);
    expect(mocks.signOut).toHaveBeenCalledWith({ redirect: false });
  });
});

describe("POST /api/session/demo", () => {
  function demoRequest(ip = "203.0.113.9"): NextRequest {
    return new NextRequest("http://localhost:3000/api/session/demo", {
      method: "POST",
      headers: { "x-forwarded-for": ip },
    });
  }

  beforeEach(() => {
    mocks.demoDisponivel.mockResolvedValue(true);
  });

  it("returns 503 when database is not configured", async () => {
    mocks.isDatabaseConfigured.mockReturnValue(false);

    const response = await POST_DEMO(demoRequest());

    expect(response.status).toBe(503);
    expect(mocks.signIn).not.toHaveBeenCalled();
  });

  it("returns 503 when the seed has not been run", async () => {
    mocks.demoDisponivel.mockResolvedValue(false);

    const response = await POST_DEMO(demoRequest());
    const json = await response.json();

    expect(response.status).toBe(503);
    expect(json.error).toContain("db:seed");
    expect(mocks.signIn).not.toHaveBeenCalled();
  });

  it("returns 429 when this IP already created too many demo accounts", async () => {
    mocks.limiteEsgotado.mockResolvedValue(true);

    const response = await POST_DEMO(demoRequest("198.51.100.4"));

    expect(response.status).toBe(429);
    expect(mocks.limiteEsgotado).toHaveBeenCalledWith("demo-ip:198.51.100.4", 10);
    expect(mocks.signIn).not.toHaveBeenCalled();
  });

  it("signs in with the demo provider, which creates a private copy", async () => {
    mocks.signIn.mockResolvedValue("http://localhost:3000/");

    const response = await POST_DEMO(demoRequest());
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({ authenticated: true, demo: true });
    expect(mocks.signIn).toHaveBeenCalledWith("demo", {
      redirect: false,
      redirectTo: "/",
    });
  });

  it("returns 500 when Auth.js rejects the demo sign-in", async () => {
    mocks.signIn.mockResolvedValue("http://localhost:3000/api/auth/error?error=CredentialsSignin");

    const response = await POST_DEMO(demoRequest());

    expect(response.status).toBe(500);
  });
});
