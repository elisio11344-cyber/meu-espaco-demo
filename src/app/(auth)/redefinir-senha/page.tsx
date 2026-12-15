import { PasswordResetForm } from "@/components/auth/password-reset-form";

export const metadata = { title: "Redefinir senha" };

export default function ResetPasswordPage() {
  return <><p className="text-xs font-black uppercase tracking-[0.16em] text-black/40">Segurança da conta</p><h1 className="mt-2 text-3xl font-black">Crie uma nova senha</h1><p className="mb-8 mt-2 text-sm text-black/50">Escolha uma senha segura para recuperar o acesso à sua conta.</p><PasswordResetForm /></>;
}
