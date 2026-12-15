import { PasswordRecoveryForm } from "@/components/auth/password-recovery-form";

export const metadata = { title: "Recuperar senha" };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return <><p className="text-xs font-black uppercase tracking-[0.16em] text-black/40">Recuperação de acesso</p><h1 className="mt-2 text-3xl font-black">Esqueceu sua senha?</h1><p className="mb-8 mt-2 text-sm text-black/50">Informe seu e-mail para receber um link seguro de recuperação.</p>{erro === "expirado" && <p role="alert" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><strong className="block">Este link expirou ou já foi utilizado.</strong><span className="mt-1 block">Solicite um novo link abaixo. Use apenas o e-mail mais recente recebido.</span></p>}<PasswordRecoveryForm /></>;
}
