import "server-only";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { nameKey } from "./name-match";
import { normalizePhone } from "./phone";
import type { Field } from "./event-spec";

/**
 * Modo demonstração: sem banco configurado, o site roda com os exemplos do repositório
 * (events/exemplo-kart.json + examples/membros-exemplo.json), tudo em memória (some ao reiniciar).
 * Liga sozinho em desenvolvimento quando faltam as chaves do Supabase, ou com DEMO_MODE=1.
 * Em produção só liga com DEMO_MODE=1 (nunca por esquecimento de chave: o painel ficaria aberto).
 */
export const isDemo = () =>
  process.env.DEMO_MODE === "1" ||
  (process.env.NODE_ENV !== "production" && !(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY));

export type DemoMember = { id: string; name: string; phone: string | null; groups: string[]; status: "active" | "inactive"; personal_token: string; last_synced_at: string | null };
export type DemoEvent = {
  id: string; slug: string; title: string; subtitle: string; price_label: string; description: string;
  starts_at: string; location: string; cover_url: string | null; status: "draft" | "open" | "closed";
  closes_at: string | null; fields: Field[];
};
export type DemoResponse = {
  id: string; event_id: string; member_id: string | null; guest_name: string | null; guest_name_key: string | null;
  typed_name: string | null; answers: Record<string, unknown>; total_cents: number; paid: boolean; updated_at: string;
};
type State = { members: DemoMember[]; events: DemoEvent[]; responses: DemoResponse[] };

const hex = (s: string, n: number) => createHash("sha256").update(s).digest("hex").slice(0, n);
const read = (p: string) => JSON.parse(readFileSync(join(process.cwd(), p), "utf8"));

function seed(): State {
  const now = new Date().toISOString();
  const byKey = new Map<string, DemoMember>();
  for (const r of read("examples/membros-exemplo.json") as { name: string; phone?: string; group?: string }[]) {
    const phone = r.phone ? normalizePhone(r.phone) : null;
    const key = phone ?? nameKey(r.name);
    const m = byKey.get(key) ?? { id: `m-${hex(key, 8)}`, name: r.name, phone, groups: [], status: "active" as const, personal_token: hex(key, 24), last_synced_at: now };
    if (r.group && !m.groups.includes(r.group)) m.groups.push(r.group);
    byKey.set(key, m);
  }
  const members = [...byKey.values()];
  const spec = read("events/exemplo-kart.json");
  const event: DemoEvent = {
    id: "e-demo", slug: spec.slug, title: spec.title, subtitle: spec.subtitle ?? "", price_label: spec.price_label ?? "",
    description: spec.description ?? "", starts_at: spec.starts_at, location: spec.location ?? "",
    cover_url: spec.cover ? `/demo/${String(spec.cover).split("/").pop()}` : null,
    status: spec.status ?? "open", closes_at: null, fields: spec.fields,
  };
  const find = (n: string) => members.find((m) => m.name === n)!;
  const resp = (who: string | null, opt: string, cents: number, extra: Partial<DemoResponse> = {}): DemoResponse => ({
    id: `r-${hex(who ?? opt + cents, 8)}`, event_id: event.id, member_id: who ? find(who).id : null, guest_name: null, guest_name_key: null,
    typed_name: who, answers: { participacao: opt }, total_cents: cents, paid: false, updated_at: now, ...extra,
  });
  return {
    members,
    events: [event],
    responses: [
      resp("Ana Teste", "ambos", 19000, { paid: true }),
      resp("João Exemplo", "kart", 15000),
      resp("Bruno Demo", "nao", 0),
      resp(null, "churras", 4000, { guest_name: "Fulano de Tal", guest_name_key: "fulano de tal", typed_name: "Fulano de Tal" }),
    ],
  };
}

const g = globalThis as unknown as { __hmDemo?: State };
export const demo = (): State => (g.__hmDemo ??= seed());

export function demoUpsertResponse(r: Omit<DemoResponse, "id" | "paid" | "updated_at">) {
  const d = demo();
  const prev = d.responses.find((x) => x.event_id === r.event_id && (r.member_id ? x.member_id === r.member_id : !x.member_id && x.guest_name_key === r.guest_name_key));
  const updated_at = new Date().toISOString();
  if (prev) Object.assign(prev, r, { updated_at });
  else d.responses.push({ ...r, id: `r-${Math.random().toString(36).slice(2, 10)}`, paid: false, updated_at });
}
