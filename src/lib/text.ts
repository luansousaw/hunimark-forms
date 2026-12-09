import type { Field } from "./event-spec";
import { brl } from "./format";

/** Primeira letra maiúscula; o resto fica como está (não quebra siglas nem nomes próprios). */
export function capFirst(s: string): string {
  const t = s.trim();
  return t.charAt(0).toLocaleUpperCase("pt-BR") + t.slice(1);
}

/** Maiúscula no começo do texto, de cada linha e depois de ". ", "! " e "? ". */
export function capSentences(s: string): string {
  return s
    .split("\n")
    .map((line) => capFirst(line).replace(/([.!?]\s+)(\S)/g, (_, p: string, c: string) => p + c.toLocaleUpperCase("pt-BR")))
    .join("\n");
}

/** Valor mostrado no cartão: texto explícito do evento, ou derivado dos preços das opções. */
export function eventPrice(label: string, fields: Field[]): string | null {
  if (label.trim()) return label.trim();
  const prices = [...new Set(fields.flatMap((f) => (f.options ?? []).map((o) => o.price_cents ?? 0)).filter((p) => p > 0))].sort((a, b) => a - b);
  if (!prices.length) return null;
  return prices.length === 1 ? brl(prices[0]) : `A partir de ${brl(prices[0])}`;
}
