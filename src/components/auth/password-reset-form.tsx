"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resetPassword } from "@/lib/auth/actions";
import type { AuthState } from "@/lib/auth/schema";

export function PasswordResetForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(resetPassword, {});
  const fields = [{ name: "password", label: "Nova senha" }, { name: "confirmPassword", label: "Confirme a nova senha" }];
  return <>
    <form action={action} noValidate className="space-y-5">
      {fields.map((field) => <div key={field.name}><label className="mb-2 block text-sm font-medium" htmlFor={field.name}>{field.label}</label><input id={field.name} name={field.name} type="password" autoComplete="new-password" required disabled={pending} aria-invalid={Boolean(state.fieldErrors?.[field.name])} aria-describedby={state.fieldErrors?.[field.name] ? `${field.name}-error` : field.name === "password" ? "password-reset-hint" : undefined} className="w-full rounded-xl border border-black/15 bg-white px-4 py-3 outline-none transition focus:border-black focus:ring-2 focus:ring-[#ffd600] disabled:opacity-60" />{field.name === "password" && <p id="password-reset-hint" className="mt-2 text-xs text-black/45">Use entre 12 e 128 caracteres.</p>}{state.fieldErrors?.[field.name] && <p id={`${field.name}-error`} className="mt-2 text-sm text-red-700">{state.fieldErrors[field.name]?.[0]}</p>}</div>)}
      <div aria-live="polite">{state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}</div>
      <button disabled={pending} className="w-full rounded-xl bg-black px-4 py-3 font-bold text-white transition hover:-translate-y-0.5 hover:bg-black/80 disabled:opacity-60">{pending ? "Alterando…" : "Definir nova senha"}</button>
    </form>
    <p className="mt-6 text-center text-sm text-black/55"><Link className="font-black underline decoration-[#ffd600] decoration-4 underline-offset-4" href="/esqueci-senha">Solicitar outro link</Link></p>
  </>;
}
