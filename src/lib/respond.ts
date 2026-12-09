import { validateAnswers } from "./answers";
import type { Field } from "./event-spec";
import { normalizePhone } from "./phone";

export type StoredEvent = {
  id: string;
  slug: string;
  status: "draft" | "open" | "closed";
  closes_at: string | null;
  fields: Field[];
};

export interface RespondStore {
  getEvent(slug: string): Promise<StoredEvent | null>;
  findActiveMemberIdByPhone(phone: string): Promise<string | null>;
  upsertResponse(r: {
    event_id: string;
    member_id: string | null;
    guest_name: string | null;
    guest_phone: string | null;
    answers: Record<string, unknown>;
    total_cents: number;
  }): Promise<void>;
}

export type SubmitResult =
  | { ok: true; total_cents: number }
  | { ok: false; status: 400 | 403 | 404 | 409; message: string; errors?: Record<string, string> };

export function isAcceptingResponses(e: Pick<StoredEvent, "status" | "closes_at">): boolean {
  return e.status === "open" && (!e.closes_at || Date.parse(e.closes_at) > Date.now());
}

export async function submitResponse(
  store: RespondStore,
  input: { slug: string; memberId?: string | null; guest?: { name: string; phone: string }; answers: Record<string, unknown> },
): Promise<SubmitResult> {
  const event = await store.getEvent(input.slug);
  if (!event || event.status === "draft") return { ok: false, status: 404, message: "Evento não encontrado" };
  if (!isAcceptingResponses(event)) return { ok: false, status: 409, message: "As respostas para este evento foram encerradas" };

  let member_id: string | null = null;
  let guest_name: string | null = null;
  let guest_phone: string | null = null;

  if (input.memberId) {
    member_id = input.memberId;
  } else if (input.guest) {
    guest_name = input.guest.name?.trim().slice(0, 120) || null;
    guest_phone = normalizePhone(input.guest.phone ?? "");
    if (!guest_name || !guest_phone)
      return { ok: false, status: 400, message: "Informe nome e celular válidos", errors: { guest: "Nome e celular obrigatórios" } };
    if (await store.findActiveMemberIdByPhone(guest_phone))
      return { ok: false, status: 409, message: "Esse celular é de um membro. Volte e procure seu nome na lista." };
  } else {
    return { ok: false, status: 403, message: "Identifique-se antes de responder" };
  }

  const v = validateAnswers(event.fields, input.answers ?? {});
  if (!v.ok) return { ok: false, status: 400, message: "Confira as respostas", errors: v.errors };

  await store.upsertResponse({ event_id: event.id, member_id, guest_name, guest_phone, answers: v.answers, total_cents: v.total_cents });
  return { ok: true, total_cents: v.total_cents };
}
