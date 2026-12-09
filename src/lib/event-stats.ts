import type { Field } from "./event-spec";

export type StatsMember = { id: string; name: string; groups: string[] };
export type StatsResponse = {
  member_id: string | null;
  guest_name: string | null;
  answers: Record<string, unknown>;
  total_cents: number;
  paid: boolean;
};

export type EventStats = {
  confirmed: number;
  declined: number;
  pending: StatsMember[];
  guests: number;
  byOption: Record<string, number>; // chave "campo:opção"
  expected_cents: number;
  paid_cents: number;
  responseRate: number;
};

/** Resumo de um evento. confirmed/declined são só membros; convidados contam à parte e entram em byOption e valores. */
export function eventStats(activeMembers: StatsMember[], responses: StatsResponse[], fields: Field[]): EventStats {
  const declineKeys = new Set(
    fields.flatMap((f) => (f.options ?? []).filter((o) => o.declines).map((o) => `${f.id}:${o.id}`)),
  );
  const byOption: Record<string, number> = {};
  let confirmed = 0, declined = 0, guests = 0, expected = 0, paid = 0;

  for (const r of responses) {
    let isDecline = false;
    for (const f of fields) {
      const v = r.answers[f.id];
      for (const id of Array.isArray(v) ? v : v === undefined ? [] : [v]) {
        const k = `${f.id}:${id}`;
        byOption[k] = (byOption[k] ?? 0) + 1;
        if (declineKeys.has(k)) isDecline = true;
      }
    }
    if (!r.member_id) guests++;
    else if (isDecline) declined++;
    else confirmed++;
    expected += r.total_cents;
    if (r.paid) paid += r.total_cents;
  }

  const answered = new Set(responses.map((r) => r.member_id).filter(Boolean));
  const pending = activeMembers.filter((m) => !answered.has(m.id));
  const activeAnswered = activeMembers.length - pending.length;

  return {
    confirmed,
    declined,
    pending,
    guests,
    byOption,
    expected_cents: expected,
    paid_cents: paid,
    responseRate: activeMembers.length ? activeAnswered / activeMembers.length : 0,
  };
}
