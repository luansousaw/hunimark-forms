"use client";

import { useActionState } from "react";
import { login } from "../actions";
import { BrandHeader } from "@/components/brand-header";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <>
      <BrandHeader />
      <main className="mx-auto mt-16 w-full max-w-sm px-4">
        <form action={action} className="grid gap-4 rounded-2xl border border-hm-line bg-hm-card p-6">
          <h1 className="text-xl font-semibold">Painel de eventos</h1>
          <label className="grid gap-1 text-sm">
            Senha
            <input
              name="password"
              type="password"
              required
              autoFocus
              autoComplete="current-password"
              className="rounded-xl border border-hm-line bg-white px-4 py-3 text-base outline-none focus:border-hm-navy focus-visible:ring-2 focus-visible:ring-hm-navy/30"
            />
          </label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button disabled={pending} className="rounded-full bg-hm-navy px-4 py-3 font-semibold text-white disabled:opacity-50">
            {pending ? "Entrando…" : "Entrar"}
          </button>
        </form>
      </main>
    </>
  );
}
