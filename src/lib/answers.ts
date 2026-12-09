import type { Field } from "./event-spec";

export type ValidateResult =
  | { ok: true; answers: Record<string, unknown>; total_cents: number; declined: boolean }
  | { ok: false; errors: Record<string, string> };

const MAX_TEXT = 1000;

/** Valida respostas contra os campos do evento. Total é sempre calculado aqui; chaves desconhecidas são descartadas. */
export function validateAnswers(fields: Field[], input: Record<string, unknown>): ValidateResult {
  const answers: Record<string, unknown> = {};
  const errors: Record<string, string> = {};
  let total = 0;
  let declined = false;

  for (const f of fields) {
    const v = input[f.id];
    const empty = v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);
    if (empty) {
      if (f.required) errors[f.id] = "Obrigatório";
      continue;
    }

    switch (f.type) {
      case "text":
      case "textarea": {
        if (typeof v !== "string") { errors[f.id] = "Texto inválido"; break; }
        const s = v.trim().slice(0, MAX_TEXT);
        if (!s) { if (f.required) errors[f.id] = "Obrigatório"; break; }
        answers[f.id] = s;
        break;
      }
      case "number": {
        const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
        if (!Number.isFinite(n)) { errors[f.id] = "Número inválido"; break; }
        answers[f.id] = n;
        break;
      }
      case "single": {
        const opt = f.options?.find((o) => o.id === v);
        if (!opt) { errors[f.id] = "Opção inválida"; break; }
        answers[f.id] = opt.id;
        total += opt.price_cents ?? 0;
        if (opt.declines) declined = true;
        break;
      }
      case "multi": {
        const ids = Array.isArray(v) ? v : [v];
        const opts = ids.map((id) => f.options?.find((o) => o.id === id));
        if (opts.some((o) => !o)) { errors[f.id] = "Opção inválida"; break; }
        const unique = [...new Set(opts.map((o) => o!.id))];
        answers[f.id] = unique;
        for (const id of unique) total += f.options!.find((o) => o.id === id)!.price_cents ?? 0;
        break;
      }
    }
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, answers, total_cents: declined ? 0 : total, declined };
}
