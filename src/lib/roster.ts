import type { Field } from "./event-spec";
import type { StatsMember } from "./event-stats";

export type RosterStatus = "confirmado" | "nao_vai" | "nao_confirmou";
export type RosterRow = {
  name: string;
  kind: "membro" | "convidado";
  groups: string[];
  status: RosterStatus;
  answers: string[]; // um por campo do evento, na ordem
  total_cents: number;
  paid: boolean;
};
type RosterResponse = {
  member_id: string | null;
  guest_name: string | null;
  answers: Record<string, unknown>;
  total_cents: number;
  paid: boolean;
  member: { name: string; groups: string[] } | null;
};

export function isDeclined(fields: Field[], answers: Record<string, unknown>): boolean {
  return fields.some((f) => {
    const v = answers[f.id];
    const ids = Array.isArray(v) ? v : v === undefined ? [] : [v];
    return ids.some((id) => f.options?.find((o) => o.id === id)?.declines);
  });
}

function answerText(f: Field, v: unknown): string {
  if (v === undefined || v === null) return "";
  const label = (id: unknown) => f.options?.find((o) => o.id === id)?.label ?? String(id);
  return Array.isArray(v) ? v.map(label).join(", ") : f.options ? label(v) : String(v);
}

/** Lista completa para controle do evento: confirmados (membros e convidados), quem não vai e quem ainda não respondeu. */
export function buildRoster(fields: Field[], activeMembers: StatsMember[], responses: RosterResponse[]): RosterRow[] {
  const answered = new Set(responses.map((r) => r.member_id).filter(Boolean));
  const rows: RosterRow[] = responses.map((r) => ({
    name: r.member?.name ?? r.guest_name ?? "—",
    kind: r.member_id ? "membro" : "convidado",
    groups: r.member?.groups ?? [],
    status: isDeclined(fields, r.answers) ? "nao_vai" : "confirmado",
    answers: fields.map((f) => answerText(f, r.answers[f.id])),
    total_cents: r.total_cents,
    paid: r.paid,
  }));
  for (const m of activeMembers.filter((m) => !answered.has(m.id))) {
    rows.push({ name: m.name, kind: "membro", groups: m.groups, status: "nao_confirmou", answers: fields.map(() => ""), total_cents: 0, paid: false });
  }
  const order: Record<RosterStatus, number> = { confirmado: 0, nao_vai: 1, nao_confirmou: 2 };
  return rows.sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name, "pt-BR"));
}
