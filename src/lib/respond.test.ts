import { describe, expect, it } from "vitest";
import { submitResponse, type RespondStore, type StoredEvent } from "./respond";
import type { Field } from "./event-spec";

const fields: Field[] = [
  {
    id: "p",
    type: "single",
    label: "Vai?",
    required: true,
    options: [
      { id: "kart", label: "Kart", price_cents: 15000 },
      { id: "nao", label: "Não", declines: true },
    ],
  },
];

function fakeStore(events: StoredEvent[], memberPhones: Record<string, string> = {}) {
  const rows: { event_id: string; member_id: string | null; guest_phone: string | null; answers: unknown; total_cents: number }[] = [];
  const store: RespondStore = {
    getEvent: async (slug) => events.find((e) => e.slug === slug) ?? null,
    findActiveMemberIdByPhone: async (phone) => Object.entries(memberPhones).find(([, p]) => p === phone)?.[0] ?? null,
    upsertResponse: async (r) => {
      const i = rows.findIndex((x) =>
        x.event_id === r.event_id && (r.member_id ? x.member_id === r.member_id : x.member_id === null && x.guest_phone === r.guest_phone),
      );
      const row = { event_id: r.event_id, member_id: r.member_id, guest_phone: r.guest_phone, answers: r.answers, total_cents: r.total_cents };
      if (i >= 0) rows[i] = row;
      else rows.push(row);
    },
  };
  return { store, rows };
}

const open: StoredEvent = { id: "e1", slug: "kart", status: "open", closes_at: null, fields };

describe("submitResponse", () => {
  it("membro responde 2x: uma linha, última resposta", async () => {
    const { store, rows } = fakeStore([open]);
    await submitResponse(store, { slug: "kart", memberId: "m1", answers: { p: "kart" } });
    const r = await submitResponse(store, { slug: "kart", memberId: "m1", answers: { p: "nao" } });
    expect(r).toEqual({ ok: true, total_cents: 0 });
    expect(rows).toHaveLength(1);
    expect(rows[0].answers).toEqual({ p: "nao" });
  });

  it("evento fechado → 409", async () => {
    const { store } = fakeStore([{ ...open, status: "closed" }]);
    expect(await submitResponse(store, { slug: "kart", memberId: "m1", answers: { p: "kart" } })).toMatchObject({ ok: false, status: 409 });
  });

  it("prazo vencido → 409", async () => {
    const { store } = fakeStore([{ ...open, closes_at: "2000-01-01T00:00:00Z" }]);
    expect(await submitResponse(store, { slug: "kart", memberId: "m1", answers: { p: "kart" } })).toMatchObject({ ok: false, status: 409 });
  });

  it("rascunho ou inexistente → 404", async () => {
    const { store } = fakeStore([{ ...open, status: "draft" }]);
    expect(await submitResponse(store, { slug: "kart", memberId: "m1", answers: {} })).toMatchObject({ ok: false, status: 404 });
    expect(await submitResponse(store, { slug: "x", memberId: "m1", answers: {} })).toMatchObject({ ok: false, status: 404 });
  });

  it("sem membro e sem convidado → 403", async () => {
    const { store } = fakeStore([open]);
    expect(await submitResponse(store, { slug: "kart", answers: { p: "kart" } })).toMatchObject({ ok: false, status: 403 });
  });

  it("resposta inválida → 400 com erros", async () => {
    const { store } = fakeStore([open]);
    expect(await submitResponse(store, { slug: "kart", memberId: "m1", answers: {} })).toMatchObject({
      ok: false,
      status: 400,
      errors: { p: expect.any(String) },
    });
  });

  it("convidado com telefone de membro ativo → 409", async () => {
    const { store } = fakeStore([open], { m1: "+5541988881111" });
    expect(
      await submitResponse(store, { slug: "kart", guest: { name: "Fulano", phone: "41 98888-1111" }, answers: { p: "kart" } }),
    ).toMatchObject({ ok: false, status: 409 });
  });

  it("convidado válido grava telefone normalizado", async () => {
    const { store, rows } = fakeStore([open]);
    const r = await submitResponse(store, { slug: "kart", guest: { name: "Visitante", phone: "41 97777-0000" }, answers: { p: "kart" } });
    expect(r).toEqual({ ok: true, total_cents: 15000 });
    expect(rows[0].guest_phone).toBe("+5541977770000");
  });

  it("convidado com telefone inválido → 400", async () => {
    const { store } = fakeStore([open]);
    expect(
      await submitResponse(store, { slug: "kart", guest: { name: "V", phone: "123" }, answers: { p: "kart" } }),
    ).toMatchObject({ ok: false, status: 400 });
  });
});
