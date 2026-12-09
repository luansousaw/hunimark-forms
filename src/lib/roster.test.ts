import { describe, expect, it } from "vitest";
import { buildRoster, isDeclined } from "./roster";
import type { Field } from "./event-spec";

const fields: Field[] = [
  { id: "p", type: "single", label: "Vai?", required: true, options: [
    { id: "kart", label: "Kart", price_cents: 15000 },
    { id: "nao", label: "Não vou", declines: true },
  ] },
  { id: "obs", type: "text", label: "Observação", required: false },
];
const members = [
  { id: "1", name: "Ana", groups: ["Terça"] },
  { id: "2", name: "Bruno", groups: ["Quinta"] },
  { id: "3", name: "Carla", groups: ["Sexta"] },
];
const resp = (o: object) => ({ member_id: null, guest_name: null, answers: {}, total_cents: 0, paid: false, member: null, ...o });

describe("isDeclined", () => {
  it("true só quando escolheu opção que declina", () => {
    expect(isDeclined(fields, { p: "nao" })).toBe(true);
    expect(isDeclined(fields, { p: "kart" })).toBe(false);
    expect(isDeclined(fields, {})).toBe(false);
  });
});

describe("buildRoster", () => {
  const responses = [
    resp({ member_id: "1", member: { name: "Ana", groups: ["Terça"] }, answers: { p: "kart", obs: "vegetariana" }, total_cents: 15000, paid: true }),
    resp({ member_id: "2", member: { name: "Bruno", groups: ["Quinta"] }, answers: { p: "nao" } }),
    resp({ guest_name: "Visitante", answers: { p: "kart" }, total_cents: 15000 }),
  ];
  const roster = buildRoster(fields, members, responses);

  it("ordem: confirmados (membros e convidados), não vão, não confirmaram", () => {
    expect(roster.map((r) => [r.name, r.status])).toEqual([
      ["Ana", "confirmado"],
      ["Visitante", "confirmado"],
      ["Bruno", "nao_vai"],
      ["Carla", "nao_confirmou"],
    ]);
  });
  it("respostas em texto, por campo, na ordem dos campos", () => {
    expect(roster[0].answers).toEqual(["Kart", "vegetariana"]);
  });
  it("quem não confirmou fica com campos vazios", () => {
    expect(roster[3].answers).toEqual(["", ""]);
  });
  it("convidado é marcado como tal", () => {
    expect(roster[1].kind).toBe("convidado");
  });
});
