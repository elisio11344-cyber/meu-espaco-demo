import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { exchangeCodeForSession, verifyOtp } = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  verifyOtp: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth: { exchangeCodeForSession, verifyOtp } })),
}));

import { GET } from "./route";

beforeEach(() => {
  vi.clearAllMocks();
  exchangeCodeForSession.mockResolvedValue({ error: null });
  verifyOtp.mockResolvedValue({ error: null });
});

describe("auth confirmation", () => {
  it("exchanges a PKCE code and opens the dashboard", async () => {
    const response = await GET(new NextRequest("http://localhost:3000/auth/confirm?code=valid-code"));
    expect(exchangeCodeForSession).toHaveBeenCalledWith("valid-code");
    expect(response.headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("verifies an email token and opens the dashboard", async () => {
    const response = await GET(new NextRequest("http://localhost:3000/auth/confirm?token_hash=valid-token&type=signup"));
    expect(verifyOtp).toHaveBeenCalledWith({ token_hash: "valid-token", type: "signup" });
    expect(response.headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("opens the password form after exchanging a recovery code", async () => {
    const response = await GET(new NextRequest("http://localhost:3000/auth/confirm?code=recovery-code&next=/redefinir-senha"));
    expect(exchangeCodeForSession).toHaveBeenCalledWith("recovery-code");
    expect(response.headers.get("location")).toBe("http://localhost:3000/redefinir-senha");
  });

  it("blocks external destinations in confirmation links", async () => {
    const response = await GET(new NextRequest("http://localhost:3000/auth/confirm?code=valid-code&next=//malicious.example"));
    expect(response.headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("returns an invalid confirmation to login", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: { message: "expired" } });
    const response = await GET(new NextRequest("http://localhost:3000/auth/confirm?code=expired"));
    expect(response.headers.get("location")).toBe("http://localhost:3000/login?erro=confirmacao");
  });

  it("returns an expired recovery link to the recovery screen", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: { message: "expired" } });
    const response = await GET(new NextRequest("http://localhost:3000/auth/confirm?code=expired&next=/redefinir-senha"));
    expect(response.headers.get("location")).toBe("http://localhost:3000/esqueci-senha?erro=expirado");
  });

  it("handles provider recovery errors without showing the login form", async () => {
    const response = await GET(new NextRequest("http://localhost:3000/auth/confirm?error_code=otp_expired&type=recovery"));
    expect(response.headers.get("location")).toBe("http://localhost:3000/esqueci-senha?erro=expirado");
  });
});
