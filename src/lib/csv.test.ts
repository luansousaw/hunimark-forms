import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it("BOM, ; e aspas", () => {
    const out = toCsv([{ nome: "Ana; Maria", obs: 'diz "oi"', total: 150 }]);
    expect(out.startsWith("﻿")).toBe(true);
    expect(out.slice(1)).toBe('nome;obs;total\r\n"Ana; Maria";"diz ""oi""";150');
  });
  it("vazio", () => expect(toCsv([])).toBe("﻿"));
  it("quebra de linha entre aspas", () => expect(toCsv([{ a: "x\ny" }]).slice(1)).toBe('a\r\n"x\ny"'));
  it("neutraliza fórmula do Excel", () => expect(toCsv([{ a: "=1+1" }]).slice(1)).toBe("a\r\n'=1+1"));
});
