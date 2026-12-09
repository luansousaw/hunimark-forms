import { validateAnswers } from "./answers";
import type { Field } from "./event-spec";
import { matchMember, nameKey } from "./name-match";

export type StoredEvent = {
  id: string;
  slug: string;
  status: "draft" | "open" | "closed";
  closes_at: string | null;
  fields: Field[];
};

export interface RespondStore {
  getEvent(slug: string): Promise<StoredEvent | null>;
  listActiveMembers(): Promise<{ id: string; name: string }[]>;
  upsertResponse(r: {
    event_id: string;
    member_id: string | null;
    typed_name: string | null;
    guest_name: string | null;
    guest_name_key: string | null;
    answers: Record<string, unknown>;
    total_cents: number;
  }): Promise<void>;
}

export type SubmitResult =
  | { ok: true; total_cents: number; matched: boolean; name: string }
  | { ok: false; status: 400 | 404 | 409; message: string; errors?: Record<string, string> };

export function isAcceptingResponses(e: Pick<StoredEvent, "status" | "closes_at">): boolean {
  return e.status === "open" && (!e.closes_at || Date.parse(e.closes_at) > Date.now());
}

/**
 * Registra a resposta. Quem responde informa nome e sobrenome; o sistema procura o membro correspondente.
 * Sem correspondência única, a resposta fica "sem vínculo" (o organizador vincula no painel). Responder de novo atualiza.
 * `memberId` (link pessoal já validado pela rota) dispensa a busca por nome.
 */
export async function submitResponse(
  store: RespondStore,
  input: { slug: string; name?: string; memberId?: string | null; answers: Record<string, unknown> },
): Promise<SubmitResult> {
  const event = await store.getEvent(input.slug);
  if (!event || event.status === "draft") return { ok: false, status: 404, message: "Evento não encontrado" };
  if (!isAcceptingResponses(event)) return { ok: false, status: 409, message: "As respostas para este evento foram encerradas" };

  const typed = (input.name ?? "").trim().replace(/\s+/g, " ").slice(0, 120);
  const members = await store.listActiveMembers();

  let member: { id: string; name: string } | null = null;
  if (input.memberId) member = members.find((m) => m.id === input.memberId) ?? null;
  if (!member) {
    if (typed.split(" ").filter(Boolean).length < 2)
      return { ok: false, status: 400, message: "Informe nome e sobrenome", errors: { name: "Informe nome e sobrenome" } };
    const m = matchMember(typed, members);
    if (m.kind === "match") member = m.member;
  }

  const v = validateAnswers(event.fields, input.answers ?? {});
  if (!v.ok) return { ok: false, status: 400, message: "Confira as respostas", errors: v.errors };

  await store.upsertResponse({
    event_id: event.id,
    member_id: member?.id ?? null,
    typed_name: typed || null,
    guest_name: member ? null : typed,
    guest_name_key: member ? null : nameKey(typed),
    answers: v.answers,
    total_cents: v.total_cents,
  });
  return { ok: true, total_cents: v.total_cents, matched: !!member, name: member?.name ?? typed };
}
