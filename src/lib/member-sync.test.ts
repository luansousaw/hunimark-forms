import { describe, expect, it } from "vitest";
import { planSync, type ExistingMember } from "./member-sync";

const m = (id: string, phone: string, name = id, groups = ["Terça"], status: "active" | "inactive" = "active"): ExistingMember => ({
  id, phone, name, groups, status,
});

describe("planSync", () => {
  it("mesmo telefone em 2 grupos vira 1 membro com 2 grupos", () => {
    const r = planSync([], [
      { name: "João", phone: "+55 41 98888-1111", group: "Terça" },
      { name: "João", phone: "41988881111", group: "Quinta" },
    ]);
    expect(r.upserts).toEqual([{ phone: "+5541988881111", name: "João", groups: ["Quinta", "Terça"], status: "active" }]);
    expect(r.report.added).toEqual(["João"]);
  });

  it("existente ausente vai para deactivate e left", () => {
    const r = planSync([m("1", "+5541988881111", "João"), m("2", "+5541988882222", "Ana")], [
      { name: "João", phone: "+5541988881111", group: "Terça" },
    ]);
    expect(r.deactivate).toEqual(["2"]);
    expect(r.report.left).toEqual(["Ana"]);
  });

  it("telefone inválido vai para invalid", () => {
    const r = planSync([], [{ name: "X", phone: "abc", group: "Terça" }]);
    expect(r.upserts).toEqual([]);
    expect(r.report.invalid).toEqual(["X (abc)"]);
  });

  it("inativo que reaparece volta como active e conta em added", () => {
    const r = planSync([m("1", "+5541988881111", "João", ["Terça"], "inactive")], [
      { name: "João", phone: "+5541988881111", group: "Terça" },
    ]);
    expect(r.upserts[0].status).toBe("active");
    expect(r.report.added).toEqual(["João"]);
  });

  it("nome existente não é sobrescrito", () => {
    const r = planSync([m("1", "+5541988881111", "João Silva (editado)")], [
      { name: "~joao", phone: "+5541988881111", group: "Terça" },
    ]);
    expect(r.upserts[0].name).toBe("João Silva (editado)");
  });

  it("mudança de grupo conta em regrouped", () => {
    const r = planSync([m("1", "+5541988881111", "João", ["Terça"])], [
      { name: "João", phone: "+5541988881111", group: "Quinta" },
    ]);
    expect(r.report.regrouped).toEqual(["João"]);
  });

  it("razão de desativação", () => {
    const existing = Array.from({ length: 10 }, (_, i) => m(String(i), `+55419888800${String(i).padStart(2, "0")}`));
    const incoming = existing.slice(0, 6).map((e) => ({ name: e.name, phone: e.phone, group: "Terça" }));
    expect(planSync(existing, incoming).deactivateRatio).toBe(0.4);
  });

  it("inativo ausente não é desativado de novo", () => {
    const r = planSync([m("1", "+5541988881111", "João", ["Terça"], "inactive")], []);
    expect(r.deactivate).toEqual([]);
    expect(r.deactivateRatio).toBe(0);
  });
});
