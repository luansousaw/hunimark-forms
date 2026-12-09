"use client";

import { useEffect, useState } from "react";

type Hit = { id: string; name: string; groups: string[] };
export type Guest = { name: string; phone: string };

const input =
  "w-full rounded-xl border border-hm-line bg-hm-bg px-4 py-3 text-base outline-none focus:border-hm-blue focus-visible:ring-2 focus-visible:ring-hm-blue/40";
const primary =
  "w-full rounded-xl bg-hm-blue px-4 py-3 font-semibold text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hm-blue-soft";

/** Passo de identificação: busca o nome + 4 dígitos, ou entra como convidado. */
export function IdentifyStep({ onMember, onGuest }: { onMember: () => void; onGuest: (g: Guest) => void }) {
  const [mode, setMode] = useState<"member" | "guest">("member");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [picked, setPicked] = useState<Hit | null>(null);
  const [digits, setDigits] = useState("");
  const [guest, setGuest] = useState<Guest>({ name: "", phone: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (picked || q.trim().length < 2) return setHits([]);
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/members/search?q=${encodeURIComponent(q)}`, { signal: ctl.signal })
        .then((r) => r.json())
        .then((d) => setHits(Array.isArray(d) ? d : []))
        .catch(() => {});
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q, picked]);

  async function confirm() {
    if (!picked) return;
    setBusy(true);
    setError("");
    const r = await fetch("/api/identify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ memberId: picked.id, digits }),
    });
    setBusy(false);
    if (r.ok) return onMember();
    setError((await r.json().catch(() => ({}))).error ?? "Não foi possível confirmar.");
  }

  if (mode === "guest")
    return (
      <div className="grid gap-3 rounded-2xl border border-hm-line bg-hm-card p-5">
        <h2 className="font-semibold">Responder como convidado</h2>
        <label className="grid gap-1 text-sm">
          Seu nome
          <input className={input} value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} autoComplete="name" />
        </label>
        <label className="grid gap-1 text-sm">
          Seu celular (WhatsApp)
          <input className={input} value={guest.phone} onChange={(e) => setGuest({ ...guest, phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="(41) 99999-9999" />
        </label>
        <button className={primary} disabled={!guest.name.trim() || guest.phone.replace(/\D/g, "").length < 10} onClick={() => onGuest(guest)}>
          Continuar
        </button>
        <button className="text-sm text-hm-blue-soft underline" onClick={() => setMode("member")}>Sou membro, voltar</button>
      </div>
    );

  return (
    <div className="grid gap-3 rounded-2xl border border-hm-line bg-hm-card p-5">
      <h2 className="font-semibold">Quem é você?</h2>
      {!picked ? (
        <>
          <label className="grid gap-1 text-sm">
            Digite seu nome
            <input className={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ex: João" autoComplete="off" />
          </label>
          {hits.length > 0 && (
            <ul className="grid gap-1" role="listbox" aria-label="Membros encontrados">
              {hits.map((h) => (
                <li key={h.id}>
                  <button
                    role="option"
                    aria-selected={false}
                    className="flex w-full items-center justify-between rounded-xl border border-hm-line px-4 py-3 text-left hover:border-hm-blue focus-visible:border-hm-blue"
                    onClick={() => { setPicked(h); setHits([]); }}
                  >
                    <span>{h.name}</span>
                    {h.groups.length > 0 && <span className="text-xs text-slate-400">{h.groups.join(" · ")}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {q.trim().length >= 2 && hits.length === 0 && <p className="text-sm text-slate-400">Nenhum membro encontrado com esse nome.</p>}
        </>
      ) : (
        <>
          <p className="text-sm">
            <strong>{picked.name}</strong>{" "}
            <button className="text-hm-blue-soft underline" onClick={() => { setPicked(null); setDigits(""); setError(""); }}>trocar</button>
          </p>
          <label className="grid gap-1 text-sm">
            Últimos 4 dígitos do seu celular
            <input
              className={`${input} tracking-[0.5em]`}
              value={digits}
              onChange={(e) => setDigits(e.target.value.replace(/\D/g, "").slice(0, 4))}
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              autoFocus
            />
          </label>
          <button className={primary} disabled={digits.length !== 4 || busy} onClick={confirm}>
            {busy ? "Confirmando…" : "Confirmar"}
          </button>
        </>
      )}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <button className="text-sm text-slate-400 underline" onClick={() => setMode("guest")}>Não estou na lista</button>
    </div>
  );
}
