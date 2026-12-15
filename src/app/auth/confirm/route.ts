import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next");
  const destination = next?.startsWith("/") && !next.startsWith("//") ? next : type === "recovery" ? "/redefinir-senha" : "/dashboard";
  const isPasswordRecovery = destination === "/redefinir-senha" || type === "recovery";
  try {
    const supabase = await createClient();
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(destination, request.url));
    }
    if (tokenHash && type) {
      const allowedTypes: EmailOtpType[] = ["email", "signup", "invite", "magiclink", "recovery", "email_change"];
      if (allowedTypes.includes(type as EmailOtpType)) {
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as EmailOtpType });
        if (!error) return NextResponse.redirect(new URL(destination, request.url));
      }
    }
  } catch {
    // The appropriate auth page displays a localized message for expired links.
  }
  return NextResponse.redirect(new URL(isPasswordRecovery ? "/esqueci-senha?erro=expirado" : "/login?erro=confirmacao", request.url));
}
