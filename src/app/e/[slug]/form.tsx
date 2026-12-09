"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Field } from "@/lib/event-spec";
import { FieldInput } from "@/components/field-input";
import { brl } from "@/lib/format";
import { IdentifyStep, type Guest } from "@/components/identify-step";

type Existing = { answers: Record<string, unknown>; total_cents: number } | null;

export function EventForm({
  slug,
  fields,
  member,
  existing,
}: {
  slug: string;
  fields: Field[];
  member: { name: string } | null;
  existing: Existing;
}) {
  const router = useRouter();
  const [guest, setGuest] = useState<Guest | null>(null);
  const [answers, setAnswers] = useState<Record<string, unknown>>(existing?.answers ?? {});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ total_cents: number } | null>(existing ? { total_cents: existing.total_cents } : null);
  const [editing, setEditing] = useState(!existing);

  if (!member && !guest) return <IdentifyStep onMember={() => router.refresh()} onGuest={setGuest} />;

  const who = member?.name ?? guest!.name;

  async function forget() {
    await fetch("/api/identify", { method: "DELETE" });
    router.refresh();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage("");
    const r = await fetch(`/api/e/${slug}/respond`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ answers, guest: member ? undefined : guest }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) {
      setErrors(d.errors ?? {});
      setMessage(d.error ?? "Não foi possível enviar.");
      return;
    }
    setDone({ total_cents: d.total_cents });
    setEditing(false);
  }

  const header = (
    <p className="mb-4 text-sm text-hm-muted">
      Respondendo como <strong className="text-hm-ink">{who}</strong>
      {member ? (
        <>{" · "}<button type="button" className="text-hm-navy underline" onClick={forget}>não é você?</button></>
      ) : (
        <>{" (convidado) · "}<button type="button" className="text-hm-navy underline" onClick={() => setGuest(null)}>voltar</button></>
      )}
    </p>
  );

  if (done && !editing)
    return (
      <div className="rounded-2xl border border-hm-line bg-hm-card p-5">
        {header}
        <p className="text-lg font-semibold">✅ Resposta registrada!</p>
        <ul className="mt-3 grid gap-1 text-sm text-hm-muted">
          {fields.map((f) => (
            <li key={f.id}>
              <span className="text-hm-muted">{f.label}:</span> {describe(f, answers[f.id])}
            </li>
          ))}
        </ul>
        {done.total_cents > 0 && <p className="mt-3">Total: <strong>{brl(done.total_cents)}</strong> (pago no local)</p>}
        <button className="mt-4 text-sm text-hm-navy underline" onClick={() => setEditing(true)}>Editar resposta</button>
      </div>
    );

  return (
    <form onSubmit={submit} className="grid gap-6 rounded-2xl border border-hm-line bg-hm-card p-5" noValidate>
      {header}
      {fields.map((f) => (
        <FieldInput key={f.id} field={f} value={answers[f.id]} error={errors[f.id]} onChange={(v) => setAnswers({ ...answers, [f.id]: v })} />
      ))}
      {message && <p role="alert" className="text-sm text-red-600">{message}</p>}
      <button
        className="w-full rounded-full bg-hm-navy px-4 py-3 font-semibold text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hm-blue"
        disabled={busy}
      >
        {busy ? "Enviando…" : existing || done ? "Salvar alteração" : "Enviar resposta"}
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
