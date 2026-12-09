import { describe, expect, it } from "vitest";
import { eventStats } from "./event-stats";
import type { Field } from "./event-spec";

const fields: Field[] = [
  {
    id: "participacao",
    type: "single",
    label: "Vai?",
    required: true,
    options: [
      { id: "kart", label: "Kart", price_cents: 15000 },
      { id: "churras", label: "Churras", price_cents: 4000 },
      { id: "ambos", label: "Ambos", price_cents: 19000 },
      { id: "nao", label: "Não vou", declines: true },
    ],
  },
];

const members = ["a", "b", "c", "d", "e"].map((id) => ({ id, name: id.toUpperCase(), groups: ["Terça"] }));
const r = (member_id: string | null, opt: string, total: number, paid = false, guest_name: string | null = null) => ({
  member_id,
  guest_name,
  answers: { participacao: opt },
  total_cents: total,
  paid,
});

describe("eventStats", () => {
  const responses = [
    r("a", "kart", 15000, true),
    r("b", "ambos", 19000),
    r("c", "nao", 0),
    r(null, "kart", 15000, false, "Visitante"),
  ];
  const s = eventStats(members, responses, fields);

  it("contagens", () => {
    expect(s.confirmed).toBe(2);
    expect(s.declined).toBe(1);
    expect(s.guests).toBe(1);
    expect(s.pending.map((m) => m.id)).toEqual(["d", "e"]);
  });
  it("por opção inclui convidados", () => expect(s.byOption).toEqual({ "participacao:kart": 2, "participacao:ambos": 1, "participacao:nao": 1 }));
  it("valores", () => {
    expect(s.expected_cents).toBe(49000);
    expect(s.paid_cents).toBe(15000);
  });
  it("taxa de resposta só de membros ativos", () => expect(s.responseRate).toBe(0.6));

  it("membro inativo que respondeu conta em confirmed mas não no denominador", () => {
    const s2 = eventStats(members, [...responses, r("x", "kart", 15000)], fields);
    expect(s2.confirmed).toBe(3);
    expect(s2.responseRate).toBe(0.6);
  });

  it("sem membros ativos não divide por zero", () => expect(eventStats([], [], fields).responseRate).toBe(0));
});
