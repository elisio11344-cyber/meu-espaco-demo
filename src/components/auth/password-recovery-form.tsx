"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "@/lib/auth/actions";
import type { AuthState } from "@/lib/auth/schema";

export function PasswordRecoveryForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, {});
  return <>
    <form action={action} noValidate className="space-y-5">
      <div><label className="mb-2 block text-sm font-medium" htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" required disabled={pending} aria-invalid={Boolean(state.fieldErrors?.email)} aria-describedby={state.fieldErrors?.email ? "email-error" : undefined} className="w-full rounded-xl border border-black/15 bg-white px-4 py-3 outline-none transition focus:border-black focus:ring-2 focus:ring-[#ffd600] disabled:opacity-60" />{state.fieldErrors?.email && <p id="email-error" className="mt-2 text-sm text-red-700">{state.fieldErrors.email[0]}</p>}</div>
      <div aria-live="polite">{state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}{state.success && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{state.success}</p>}</div>
      <button disabled={pending} className="w-full rounded-xl bg-black px-4 py-3 font-bold text-white transition hover:-translate-y-0.5 hover:bg-black/80 disabled:opacity-60">{pending ? "Enviando…" : "Enviar link de recuperação"}</button>
    </form>
    <p className="mt-6 text-center text-sm text-black/55"><Link className="font-black underline decoration-[#ffd600] decoration-4 underline-offset-4" href="/login">Voltar para o login</Link></p>
  </>;
}
