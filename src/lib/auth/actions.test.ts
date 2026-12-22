import { beforeEach, describe, expect, it, vi } from "vitest";
const { auth } = vi.hoisted(() => ({ auth: { signInWithPassword: vi.fn(), signUp: vi.fn(), signOut: vi.fn(), resetPasswordForEmail: vi.fn(), updateUser: vi.fn(), getUser: vi.fn() } }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn(async () => ({ auth })) }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(`REDIRECT:${url}`); } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers({ host: "localhost:3000" })) }));
import { login, register, requestPasswordReset, resetPassword, logout } from "./actions";
function form(values: Record<string, string>) { const data = new FormData(); Object.entries(values).forEach(([key, value]) => data.set(key, value)); return data; }
const credentials = { displayName: "Usuário Teste", email: "user@example.com", password: "password1234", confirmPassword: "password1234" };
beforeEach(() => vi.resetAllMocks());
describe("authentication actions", () => {
  it("rejects invalid inputs before calling Supabase", async () => { expect((await login({}, form({ email: "invalid", password: "" }))).fieldErrors?.email).toBeDefined(); expect(auth.signInWithPassword).not.toHaveBeenCalled(); });
  it("translates rejected credentials", async () => { auth.signInWithPassword.mockResolvedValue({ error: { code: "invalid_credentials" } }); expect((await login({}, form(credentials))).error).toBe("E-mail ou senha incorretos."); });
  it("redirects after login", async () => { auth.signInWithPassword.mockResolvedValue({ error: null }); await expect(login({}, form(credentials))).rejects.toThrow("REDIRECT:/dashboard"); });
  it("returns to a protected internal path after login", async () => { auth.signInWithPassword.mockResolvedValue({ error: null }); await expect(login({}, form({ ...credentials, next: "/financas?tab=contas" }))).rejects.toThrow("REDIRECT:/financas?tab=contas"); });
  it("blocks external login redirects", async () => { auth.signInWithPassword.mockResolvedValue({ error: null }); await expect(login({}, form({ ...credentials, next: "//malicious.example" }))).rejects.toThrow("REDIRECT:/dashboard"); });
  it("explains confirmation when signup returns no session", async () => { auth.signUp.mockResolvedValue({ data: { session: null }, error: null }); expect((await register({}, form(credentials))).success).toContain("e-mail de confirmação"); });
  it("redirects after signup with a session", async () => { auth.signUp.mockResolvedValue({ data: { session: {} }, error: null }); await expect(register({}, form(credentials))).rejects.toThrow("REDIRECT:/dashboard"); });
  it("registers profile metadata and the confirmation return URL", async () => {
    auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
    await register({}, form(credentials));
    expect(auth.signUp).toHaveBeenCalledWith(expect.objectContaining({
      email: "user@example.com",
      options: expect.objectContaining({ data: { display_name: "Usuário Teste" }, emailRedirectTo: expect.stringContaining("/auth/confirm") }),
    }));
  });
  it("returns a localized connectivity error", async () => { auth.signInWithPassword.mockRejectedValue(new Error("network")); expect((await login({}, form(credentials))).error).toContain("Não foi possível conectar"); });
  it("sends a neutral recovery response with the correct return URL", async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ error: null });
    const result = await requestPasswordReset({}, form({ email: "USER@example.com" }));
    expect(result.success).toContain("Se existir uma conta");
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("user@example.com", { redirectTo: "http://localhost:3000/auth/confirm?next=/redefinir-senha" });
  });
  it("validates recovery emails before calling Supabase", async () => {
    expect((await requestPasswordReset({}, form({ email: "inválido" }))).fieldErrors?.email).toBeDefined();
    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
  });
  it("updates the password from a recovery session and returns to login", async () => {
    auth.getUser.mockResolvedValue({ data: { user: { id: "user-id" } }, error: null });
    auth.updateUser.mockResolvedValue({ error: null });
    auth.signOut.mockResolvedValue({ error: null });
    await expect(resetPassword({}, form({ password: "new-password-123", confirmPassword: "new-password-123" }))).rejects.toThrow("REDIRECT:/login?senha=alterada");
    expect(auth.updateUser).toHaveBeenCalledWith({ password: "new-password-123" });
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "global" });
  });
  it("rejects a password reset without a valid recovery session", async () => {
    auth.getUser.mockResolvedValue({ data: { user: null }, error: { code: "session_not_found" } });
    expect((await resetPassword({}, form({ password: "new-password-123", confirmPassword: "new-password-123" }))).error).toContain("inválido ou expirou");
    expect(auth.updateUser).not.toHaveBeenCalled();
  });
  it("signs out the current session before redirecting", async () => { auth.signOut.mockResolvedValue({ error: null }); await expect(logout()).rejects.toThrow("REDIRECT:/login"); expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" }); });
  it("does not claim logout succeeded if the provider fails", async () => { auth.signOut.mockResolvedValue({ error: { code: "error" } }); expect((await logout()).error).toBeDefined(); });
});
