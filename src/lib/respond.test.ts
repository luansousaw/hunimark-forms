import { describe, expect, it } from "vitest";
import { isAcceptingResponses, submitResponse, type RespondStore, type StoredEvent } from "./respond";

const event: StoredEvent = {
  id: "e1", slug: "kart", status: "open", closes_at: null,
  fields: [{ id: "p", type: "single", label: "Vai?", required: true, options: [{ id: "kart", label: "Kart", price_cents: 15000 }, { id: "nao", label: "Não", declines: true }] }],
};
const members = [{ id: "m1", name: "Ana Teste" }, { id: "m2", name: "João Exemplo" }, { id: "m3", name: "João Exemplo Silva" }, { id: "m4", name: "Carlos Souza Lima" }, { id: "m5", name: "Carlos Souza Neto" }];

function fake(ev: StoredEvent | null = event) {
  const saved: Parameters<RespondStore["upsertResponse"]>[0][] = [];
  const store: RespondStore = {
    getEvent: async () => ev,
    listActiveMembers: async () => members,
    upsertResponse: async (r) => void saved.push(r),
  };
  return { store, saved };
}
const ok = { p: "kart" };

describe("submitResponse", () => {
  it("nome casa com um membro: grava vinculado, com o que foi digitado", async () => {
    const { store, saved } = fake();
    const r = await submitResponse(store, { slug: "kart", name: "  ana   teste ", answers: ok });
    expect(r).toEqual({ ok: true, total_cents: 15000, matched: true, name: "Ana Teste" });
    expect(saved[0]).toMatchObject({ member_id: "m1", typed_name: "ana teste", guest_name: null, guest_name_key: null, total_cents: 15000 });
  });

  it("nome sem correspondência: grava sem vínculo, com chave normalizada", async () => {
    const { store, saved } = fake();
    const r = await submitResponse(store, { slug: "kart", name: "Fulano de Tál", answers: ok });
    expect(r).toMatchObject({ ok: true, matched: false, name: "Fulano de Tál" });
    expect(saved[0]).toMatchObject({ member_id: null, guest_name: "Fulano de Tál", guest_name_key: "fulano de tal" });
  });

  it("homônimo ambíguo vira sem vínculo (organizador resolve)", async () => {
    const { store, saved } = fake();
    await submitResponse(store, { slug: "kart", name: "Carlos Souza", answers: ok });
    expect(saved[0].member_id).toBeNull();
  });

  it("link pessoal (memberId) dispensa o nome", async () => {
    const { store, saved } = fake();
    const r = await submitResponse(store, { slug: "kart", memberId: "m3", answers: ok });
    expect(r).toMatchObject({ ok: true, matched: true, name: "João Exemplo Silva" });
    expect(saved[0].member_id).toBe("m3");
  });

  it("exige nome e sobrenome", async () => {
    const { store } = fake();
    expect(await submitResponse(store, { slug: "kart", name: "Ana", answers: ok })).toMatchObject({ ok: false, status: 400, errors: { name: expect.any(String) } });
    expect(await submitResponse(store, { slug: "kart", answers: ok })).toMatchObject({ ok: false, status: 400 });
  });

  it("respostas inválidas: 400 com erros por campo, nada gravado", async () => {
    const { store, saved } = fake();
    const r = await submitResponse(store, { slug: "kart", name: "Ana Teste", answers: {} });
    expect(r).toMatchObject({ ok: false, status: 400, errors: { p: expect.any(String) } });
    expect(saved).toHaveLength(0);
  });

  it("preço enviado pelo cliente é ignorado", async () => {
    const { store } = fake();
    const r = await submitResponse(store, { slug: "kart", name: "Ana Teste", answers: { ...ok, total_cents: 1 } });
    expect(r).toMatchObject({ ok: true, total_cents: 15000 });
  });

  it("evento inexistente/rascunho: 404; encerrado: 409", async () => {
    expect(await submitResponse(fake(null).store, { slug: "x", name: "Ana Teste", answers: ok })).toMatchObject({ status: 404 });
    expect(await submitResponse(fake({ ...event, status: "draft" }).store, { slug: "x", name: "Ana Teste", answers: ok })).toMatchObject({ status: 404 });
    expect(await submitResponse(fake({ ...event, status: "closed" }).store, { slug: "x", name: "Ana Teste", answers: ok })).toMatchObject({ status: 409 });
  });
});

describe("isAcceptingResponses", () => {
  it("aberto e dentro do prazo", () => {
    expect(isAcceptingResponses({ status: "open", closes_at: null })).toBe(true);
    expect(isAcceptingResponses({ status: "open", closes_at: new Date(Date.now() - 1000).toISOString() })).toBe(false);
    expect(isAcceptingResponses({ status: "closed", closes_at: null })).toBe(false);
  });
});
