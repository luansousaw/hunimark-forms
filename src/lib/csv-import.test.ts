import { describe, expect, it } from "vitest";
import { membersFromCsv, parseCsv } from "./csv-import";

describe("parseCsv", () => {
  it("detecta ; e vírgula, BOM, aspas e quebras de linha", () => {
    expect(parseCsv('﻿a;b\r\n"x;1";"y ""z"""\n')).toEqual([["a", "b"], ["x;1", 'y "z"']]);
    expect(parseCsv("a,b\n1,2")).toEqual([["a", "b"], ["1", "2"]]);
  });
});

describe("membersFromCsv", () => {
  it("cabeçalhos em português, em qualquer ordem e com acento", () => {
    const r = membersFromCsv("Grupo;Nome;Celular\nTerça;Ana Teste;41 90000-0003\nQuinta;Bruno Demo;");
    expect(r).toEqual([
      { name: "Ana Teste", phone: "41 90000-0003", group: "Terça" },
      { name: "Bruno Demo", phone: "", group: "Quinta" },
    ]);
  });
  it("só nome também vale", () => {
    expect(membersFromCsv("nome\nMaria Silva")).toEqual([{ name: "Maria Silva", phone: null, group: null }]);
  });
  it("sem coluna de nome: erro claro", () => {
    expect(() => membersFromCsv("telefone\n123")).toThrow(/coluna "nome"/);
  });
});
