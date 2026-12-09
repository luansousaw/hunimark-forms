import { describe, expect, it } from "vitest";
import { matchMember, nameKey } from "./name-match";

const m = (name: string) => ({ id: name, name });
const members = [m("Ana Teste"), m("João Exemplo"), m("João Exemplo Silva"), m("Maria da Conceição Alves"), m("Bruno Demo"), m("Carlos Souza"), m("Carlos Sousa")];

describe("nameKey", () => {
  it("ignora acento, caixa, pontuação e espaços repetidos", () => {
    expect(nameKey("  JOÃO   d'Ávila-Silva ")).toBe("joao d avila silva");
  });
});

describe("matchMember", () => {
  const id = (r: ReturnType<typeof matchMember<{ name: string }>>) => (r.kind === "match" ? r.member.name : r.kind);

  it("nome igual, sem acento e em minúsculas", () => {
    expect(id(matchMember("ana teste", members))).toBe("Ana Teste");
    expect(id(matchMember("joao exemplo", members))).toBe("João Exemplo");
  });
  it("homônimo exato vence o mais comprido (nível mais exato primeiro)", () => {
    expect(id(matchMember("João Exemplo", members))).toBe("João Exemplo");
    expect(id(matchMember("João Exemplo Silva", members))).toBe("João Exemplo Silva");
  });
  it("primeiro + último nome encontra nome composto", () => {
    expect(id(matchMember("João Silva", members))).toBe("João Exemplo Silva");
    expect(id(matchMember("Maria Alves", members))).toBe("Maria da Conceição Alves");
  });
  it("nome do meio a mais ou a menos", () => {
    expect(id(matchMember("Bruno Carlos Demo", members))).toBe("Bruno Demo");
  });
  it("tolera erro de uma letra em palavra longa", () => {
    expect(id(matchMember("Mariaa Conceicao Alves", members))).toBe("Maria da Conceição Alves");
    expect(id(matchMember("Bruno Demmo", members))).toBe("none"); // 'demo' tem 4 letras: sem tolerância
  });
  it("não confunde palavras curtas parecidas", () => {
    expect(id(matchMember("Ani Teste", members))).toBe("none");
  });
  it("dois candidatos no mesmo nível: ambíguo", () => {
    const r = matchMember("Carlos Souza", [m("Carlos Souza Lima"), m("Carlos Souza Neto")]);
    expect(r.kind).toBe("ambiguous");
  });
  it("só o primeiro nome ou vazio não casa", () => {
    expect(matchMember("Ana", members).kind).toBe("none");
    expect(matchMember("   ", members).kind).toBe("none");
  });
  it("pessoa que não é membro", () => {
    expect(matchMember("Fulano de Tal", members).kind).toBe("none");
  });
});
