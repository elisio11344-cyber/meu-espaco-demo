import { describe, expect, it } from "vitest";
import { loginSchema, passwordRecoverySchema, passwordResetSchema, registerSchema } from "./schema";
import { authErrorMessage } from "./errors";
describe("auth validation", () => {
  it("rejects invalid email and blank password", () => { expect(loginSchema.safeParse({ email: "invalid", password: "" }).success).toBe(false); });
  it("accepts existing passwords shorter than registration minimum", () => { expect(loginSchema.safeParse({ email: "user@example.com", password: "short" }).success).toBe(true); });
  it("requires twelve characters and matching passwords for registration", () => {
    expect(registerSchema.safeParse({ displayName: "Usuário", email: "user@example.com", password: "short", confirmPassword: "short" }).success).toBe(false);
    const result = registerSchema.safeParse({ displayName: "Usuário", email: "user@example.com", password: "password1234", confirmPassword: "different" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.flatten().fieldErrors.confirmPassword).toEqual(["As senhas não coincidem."]);
  });
  it("requires a valid display name for registration", () => {
    const result = registerSchema.safeParse({ displayName: "A", email: "user@example.com", password: "password1234", confirmPassword: "password1234" });
    expect(result.success).toBe(false);
  });
  it("normalizes email without modifying passwords", () => { expect(loginSchema.parse({ email: "USER@example.com", password: " pass " })).toEqual({ email: "user@example.com", password: " pass " }); });
  it("validates recovery emails", () => { expect(passwordRecoverySchema.safeParse({ email: "user@example.com" }).success).toBe(true); expect(passwordRecoverySchema.safeParse({ email: "invalid" }).success).toBe(false); });
  it("requires a matching reset password with twelve characters", () => { expect(passwordResetSchema.safeParse({ password: "short", confirmPassword: "short" }).success).toBe(false); expect(passwordResetSchema.safeParse({ password: "password1234", confirmPassword: "different" }).success).toBe(false); expect(passwordResetSchema.safeParse({ password: "password1234", confirmPassword: "password1234" }).success).toBe(true); });
  it("never exposes raw provider errors", () => { expect(authErrorMessage("invalid_credentials")).toBe("E-mail ou senha incorretos."); expect(authErrorMessage("internal_error")).toBe("Não foi possível concluir a solicitação. Tente novamente."); });
});
