import { PasswordRecoveryForm } from "@/components/auth/password-recovery-form";

export const metadata = { title: "Recuperar senha" };

export default function ForgotPasswordPage() {
  return <><p className="text-xs font-black uppercase tracking-[0.16em] text-black/40">Recuperação de acesso</p><h1 className="mt-2 text-3xl font-black">Esqueceu sua senha?</h1><p className="mb-8 mt-2 text-sm text-black/50">Informe seu e-mail para receber um link seguro de recuperação.</p><PasswordRecoveryForm /></>;
}
