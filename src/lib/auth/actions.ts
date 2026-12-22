"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { loginSchema, passwordRecoverySchema, passwordResetSchema, registerSchema, type AuthState } from "./schema";
import { authErrorMessage } from "./errors";

function safeDestination(value: FormDataEntryValue | null) {
  const destination = typeof value === "string" ? value : "";
  return destination.startsWith("/") && !destination.startsWith("//") ? destination : "/dashboard";
}

async function siteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (configured) {
    const url = new URL(configured);
    const localHttp = url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1");
    if (url.protocol === "https:" || localHttp) return url.origin;
  }
  if (process.env.NODE_ENV === "production") throw new Error("NEXT_PUBLIC_SITE_URL must be configured in production");
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost:3000";
  return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? `http://${host}` : "http://localhost:3000";
}

export async function login(_state: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) return { error: authErrorMessage(error.code) };
  } catch { return { error: "Não foi possível conectar. Tente novamente em instantes." }; }
  revalidatePath("/", "layout");
  redirect(safeDestination(formData.get("next")));
}
export async function register(_state: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  let hasSession = false;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${await siteUrl()}/auth/confirm`,
        data: {
          display_name: parsed.data.displayName,
        },
      },
    });
    if (error) return { error: authErrorMessage(error.code) };
    hasSession = Boolean(data.session);
  } catch { return { error: "Não foi possível conectar. Tente novamente em instantes." }; }
  if (hasSession) { revalidatePath("/", "layout"); redirect("/dashboard"); }
  return { success: "Se o cadastro puder ser concluído, você receberá um e-mail de confirmação. Verifique sua caixa de entrada antes de entrar." };
}
export async function requestPasswordReset(_state: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = passwordRecoverySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${await siteUrl()}/auth/confirm?next=/redefinir-senha`,
    });
    if (error) return { error: authErrorMessage(error.code) };
  } catch { return { error: "Não foi possível conectar. Tente novamente em instantes." }; }
  return { success: "Se existir uma conta para este e-mail, enviaremos um link para redefinir a senha. Verifique também a pasta de spam." };
}
export async function resetPassword(_state: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = passwordResetSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  try {
    const supabase = await createClient();
    const { data: { user }, error: sessionError } = await supabase.auth.getUser();
    if (!user || sessionError) return { error: "O link de recuperação é inválido ou expirou. Solicite um novo link." };
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) {
      if (error.code === "session_not_found" || error.code === "refresh_token_not_found") {
        return { error: "O link de recuperação é inválido ou expirou. Solicite um novo link." };
      }
      return { error: authErrorMessage(error.code) };
    }
    await supabase.auth.signOut({ scope: "global" });
  } catch { return { error: "Não foi possível conectar. Tente novamente em instantes." }; }
  revalidatePath("/", "layout");
  redirect("/login?senha=alterada");
}
export async function logout(): Promise<AuthState> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) return { error: "Não foi possível sair. Tente novamente." };
  } catch { return { error: "Não foi possível conectar para sair. Tente novamente." }; }
  revalidatePath("/", "layout");
  redirect("/login");
}
