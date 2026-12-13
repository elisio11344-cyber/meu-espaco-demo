"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { loginSchema, registerSchema, type AuthState } from "./schema";
import { authErrorMessage } from "./errors";

function safeDestination(value: FormDataEntryValue | null) {
  const destination = typeof value === "string" ? value : "";
  return destination.startsWith("/") && !destination.startsWith("//") ? destination : "/dashboard";
}

async function siteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (configured?.startsWith("http://") || configured?.startsWith("https://")) return configured;
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${protocol}://${host}` : "http://localhost:3000";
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
export async function logout(): Promise<AuthState> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) return { error: "Não foi possível sair. Tente novamente." };
  } catch { return { error: "Não foi possível conectar para sair. Tente novamente." }; }
  revalidatePath("/", "layout");
  redirect("/login");
}
