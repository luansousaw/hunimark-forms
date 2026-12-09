"use client";

import { useEffect, useState } from "react";
import type { Field } from "@/lib/event-spec";
import { FieldInput } from "@/components/field-input";
import { brl } from "@/lib/format";

type Existing = { answers: Record<string, unknown>; total_cents: number } | null;
const NAME_KEY = "hm_name";

export function EventForm({
  slug,
  fields,
  member,
  token,
  existing,
}: {
  slug: string;
  fields: Field[];
  member: { name: string } | null;
  token?: string;
  existing: Existing;
}) {
  const [asMember, setAsMember] = useState(!!member); // link pessoal: nome já conhecido
  const [name, setName] = useState("");
  const [answers, setAnswers] = useState<Record<string, unknown>>(existing?.answers ?? {});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ total_cents: number; name: string; matched: boolean } | null>(
    existing && member ? { total_cents: existing.total_cents, name: member.name, matched: true } : null,
  );
  const [editing, setEditing] = useState(!done);

  // lembra o nome digitado neste aparelho (só conveniência; nada é enviado por isso)
  useEffect(() => {
    if (!member) setName(localStorage.getItem(NAME_KEY) ?? "");
  }, [member]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage("");
    const r = await fetch(`/api/e/${slug}/respond`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ answers, name: asMember ? member!.name : name, t: asMember ? token : undefined }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) {
      setErrors(d.errors ?? {});
      setMessage(d.error ?? "Não foi possível enviar.");
      return;
    }
    if (!asMember) localStorage.setItem(NAME_KEY, name.trim());
    setDone({ total_cents: d.total_cents, name: d.name, matched: d.matched });
    setEditing(false);
  }

  if (done && !editing)
    return (
      <div className="rounded-2xl border border-hm-line bg-hm-card p-5">
        <p className="text-lg font-semibold">✅ Resposta registrada, {done.name.split(" ")[0]}!</p>
        <ul className="mt-3 grid gap-1 text-sm text-hm-muted">
          {fields.map((f) => (
            <li key={f.id}>
              <span className="text-hm-muted">{f.label}:</span> {describe(f, answers[f.id])}
            </li>
          ))}
        </ul>
        {done.total_cents > 0 && <p className="mt-3">Total: <strong>{brl(done.total_cents)}</strong> (pago no local)</p>}
        {!done.matched && (
          <p className="mt-3 rounded-xl bg-hm-raised p-3 text-sm text-hm-muted">
            Não encontramos esse nome na lista de membros. Sua resposta foi registrada e o organizador vai conferir.
          </p>
        )}
        <button className="mt-4 text-sm text-hm-navy underline" onClick={() => setEditing(true)}>Editar resposta</button>
      </div>
    );

  return (
    <form onSubmit={submit} className="grid gap-6 rounded-2xl border border-hm-line bg-hm-card p-5" noValidate>
      {asMember ? (
        <p className="text-sm text-hm-muted">
          Respondendo como <strong className="text-hm-ink">{member!.name}</strong>
          {" · "}
          <button type="button" className="text-hm-navy underline" onClick={() => setAsMember(false)}>não é você?</button>
        </p>
      ) : (
        <div>
          <label htmlFor="nome" className="mb-1 block font-medium">Nome e sobrenome <span className="text-red-600">*</span></label>
          <input
            id="nome"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            placeholder="Ex.: João Silva"
            aria-invalid={!!errors.name}
            className="w-full rounded-xl border border-hm-line bg-white px-4 py-3 focus:border-hm-navy focus:outline-none"
          />
          {errors.name && <p role="alert" className="mt-1 text-sm text-red-600">{errors.name}</p>}
        </div>
      )}
      {fields.map((f) => (
        <FieldInput key={f.id} field={f} value={answers[f.id]} error={errors[f.id]} onChange={(v) => setAnswers({ ...answers, [f.id]: v })} />
      ))}
      {message && !errors.name && <p role="alert" className="text-sm text-red-600">{message}</p>}
      <button
        className="w-full rounded-full bg-hm-navy px-4 py-3 font-semibold text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hm-blue"
        disabled={busy}
      >
        {busy ? "Enviando…" : done ? "Salvar alteração" : "Enviar resposta"}
      </button>
    </form>
  );
}

function describe(f: Field, v: unknown): string {
  if (v === undefined || v === "" || v === null) return "—";
  if (f.type === "single") return f.options?.find((o) => o.id === v)?.label ?? String(v);
  if (f.type === "multi") return (v as string[]).map((id) => f.options?.find((o) => o.id === id)?.label ?? id).join(", ");
  return String(v);
}
