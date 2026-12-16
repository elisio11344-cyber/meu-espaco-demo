import { afterEach, describe, expect, it, vi } from "vitest";
import { isAuthEnabled } from "./config";

afterEach(() => vi.unstubAllEnvs());

describe("authentication mode", () => {
  it("keeps the app in local mode by default even with Supabase configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    vi.stubEnv("NEXT_PUBLIC_AUTH_ENABLED", "false");
    expect(isAuthEnabled()).toBe(false);
  });

  it("enables authentication only when explicitly requested and configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    vi.stubEnv("NEXT_PUBLIC_AUTH_ENABLED", "true");
    expect(isAuthEnabled()).toBe(true);
  });
});
