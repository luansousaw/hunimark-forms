import { describe, expect, it } from "vitest";
import { validateAnswers } from "./answers";
import type { Field } from "./event-spec";

const fields: Field[] = [
  {
    id: "participacao",
    type: "single",
    label: "Vai para o kart?",
    required: true,
    options: [
      { id: "kart", label: "Vou somente no kart", price_cents: 15000 },
      { id: "churras", label: "Vou somente no churrasco", price_cents: 4000 },
      { id: "ambos", label: "Kart e churrasco", price_cents: 19000 },
      { id: "nao", label: "Não vou", declines: true },
    ],
  },
  { id: "obs", type: "textarea", label: "Observação", required: false },
  {
    id: "extras",
    type: "multi",
    label: "Extras",
    required: false,
    options: [
      { id: "camisa", label: "Camisa", price_cents: 5000 },
      { id: "foto", label: "Foto", price_cents: 1000 },
    ],
  },
  { id: "acomp", type: "number", label: "Acompanhantes", required: false },
];

describe("validateAnswers", () => {
  it("opção com preço", () =>
    expect(validateAnswers(fields, { participacao: "ambos" })).toEqual({
      ok: true,
      answers: { participacao: "ambos" },
      total_cents: 19000,
      declined: false,
    }));

  it("não vou", () =>
    expect(validateAnswers(fields, { participacao: "nao" })).toMatchObject({ ok: true, total_cents: 0, declined: true }));

  it("obrigatório vazio", () =>
    expect(validateAnswers(fields, {})).toMatchObject({ ok: false, errors: { participacao: expect.any(String) } }));

  it("opção inexistente", () => expect(validateAnswers(fields, { participacao: "xyz" }).ok).toBe(false));

  it("descarta chave extra e preço do cliente", () =>
    expect(validateAnswers(fields, { participacao: "kart", total_cents: 1 })).toEqual({
      ok: true,
      answers: { participacao: "kart" },
      total_cents: 15000,
      declined: false,
    }));

  it("multi soma preços", () =>
    expect(validateAnswers(fields, { participacao: "kart", extras: ["camisa", "foto"] })).toMatchObject({
      ok: true,
      total_cents: 21000,
    }));

  it("multi com opção inexistente", () =>
    expect(validateAnswers(fields, { participacao: "kart", extras: ["xx"] }).ok).toBe(false));

  it("number inválido", () =>
    expect(validateAnswers(fields, { participacao: "kart", acomp: "abc" }).ok).toBe(false));

  it("texto aparado e limitado a 1000", () => {
    const r = validateAnswers(fields, { participacao: "kart", obs: "  " + "a".repeat(1200) });
    expect(r.ok && (r.answers.obs as string).length).toBe(1000);
  });
});
