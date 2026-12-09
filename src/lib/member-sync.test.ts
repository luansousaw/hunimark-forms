import { describe, expect, it } from "vitest";
import { planSync, type ExistingMember } from "./member-sync";

const ex = (o: Partial<ExistingMember> & { id: string; name: string }): ExistingMember => ({ phone: null, groups: [], status: "active", ...o });

describe("planSync", () => {
  it("junta grupos do mesmo telefone e normaliza o número", () => {
    const r = planSync([], [
      { name: "João", phone: "+55 41 98888-1111", group: "Terça" },
      { name: "João", phone: "(41) 98888-1111", group: "Quinta" },
    ]);
    expect(r.upserts).toEqual([{ id: undefined, phone: "+5541988881111", name: "João", groups: ["Quinta", "Terça"], status: "active" }]);
    expect(r.report.added).toEqual(["João"]);
  });

  it("aceita membro sem telefone e sem grupo; avisa na lista noPhone", () => {
    const r = planSync([], [{ name: "Maria Silva" }]);
    expect(r.upserts).toEqual([{ id: undefined, phone: null, name: "Maria Silva", groups: [], status: "active" }]);
    expect(r.report.noPhone).toEqual(["Maria Silva"]);
  });

  it("telefone inválido: cadastra sem telefone e reporta", () => {
    const r = planSync([], [{ name: "Pedro Dias", phone: "123" }]);
    expect(r.report.invalid).toEqual(["Pedro Dias (123)"]);
    expect(r.upserts[0].phone).toBeNull();
  });

  it("linha sem nome é ignorada", () => {
    expect(planSync([], [{ name: "  ", phone: "+5541988881111" }]).upserts).toEqual([]);
  });

  it("mantém o nome existente (pode ter sido corrigido no painel)", () => {
    const r = planSync([ex({ id: "1", name: "João Corrigido", phone: "+5541988881111" })], [{ name: "joao", phone: "+5541988881111", group: "Terça" }]);
    expect(r.upserts[0]).toMatchObject({ id: "1", name: "João Corrigido" });
  });

  it("nome já cadastrado sem telefone ganha o telefone", () => {
    const r = planSync([ex({ id: "1", name: "Ana Teste" })], [{ name: "ana teste", phone: "+5541900000003", group: "Terça" }]);
    expect(r.upserts).toEqual([{ id: "1", phone: "+5541900000003", name: "Ana Teste", groups: ["Terça"], status: "active" }]);
    expect(r.report.added).toEqual([]);
  });

  it("linha sem telefone casa com membro já cadastrado com telefone (mesmo nome, único)", () => {
    const r = planSync([ex({ id: "1", name: "Ana Teste", phone: "+5541900000003" })], [{ name: "Ana Teste" }]);
    expect(r.upserts[0]).toMatchObject({ id: "1", phone: "+5541900000003" });
  });

  it("homônimos com telefones diferentes continuam separados", () => {
    const r = planSync([], [
      { name: "João Silva", phone: "+5541988881111" },
      { name: "João Silva", phone: "+5541988882222" },
    ]);
    expect(r.upserts).toHaveLength(2);
  });

  it("quem sumiu vira inativo; inativo já existente não conta de novo; quem volta é re-adicionado", () => {
    const existing = [
      ex({ id: "1", name: "A", phone: "+5541988881111" }),
      ex({ id: "2", name: "B", phone: "+5541988882222" }),
      ex({ id: "3", name: "C", phone: "+5541988883333", status: "inactive" }),
    ];
    const r = planSync(existing, [{ name: "A", phone: "+5541988881111" }, { name: "C", phone: "+5541988883333" }]);
    expect(r.deactivate).toEqual(["2"]);
    expect(r.report.left).toEqual(["B"]);
    expect(r.report.added).toEqual(["C"]);
    expect(r.deactivateRatio).toBe(0.5);
  });

  it("deactivateMissing:false só adiciona e atualiza", () => {
    const r = planSync([ex({ id: "1", name: "A", phone: "+5541988881111" })], [{ name: "Novo", phone: "+5541988889999" }], { deactivateMissing: false });
    expect(r.deactivate).toEqual([]);
    expect(r.deactivateRatio).toBe(0);
  });

  it("mudança de grupo é reportada", () => {
    const r = planSync([ex({ id: "1", name: "A", phone: "+5541988881111", groups: ["Terça"] })], [{ name: "A", phone: "+5541988881111", group: "Quinta" }]);
    expect(r.report.regrouped).toEqual(["A"]);
  });
});
