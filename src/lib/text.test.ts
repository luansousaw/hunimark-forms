import { describe, expect, it } from "vitest";
import { capFirst, capSentences, eventPrice } from "./text";
import { brl } from "./format";

describe("capFirst", () => {
  it("primeira letra maiúscula, resto intacto", () => {
    expect(capFirst("vou somente no kart")).toBe("Vou somente no kart");
    expect(capFirst("  quarta noite")).toBe("Quarta noite");
    expect(capFirst("")).toBe("");
    expect(capFirst("123 vagas")).toBe("123 vagas");
  });
});

describe("capSentences", () => {
  it("maiúscula depois de ponto, ! ? e quebra de linha", () => {
    expect(capSentences("último encontro do ano! kart às 17h. churrasco depois?\nvenha cedo")).toBe(
      "Último encontro do ano! Kart às 17h. Churrasco depois?\nVenha cedo",
    );
  });
  it("não mexe em números decimais nem abreviações com ponto sem espaço", () => {
    expect(capSentences("custa 1.5 mil. ok")).toBe("Custa 1.5 mil. Ok");
  });
});

describe("eventPrice", () => {
  const opt = (id: string, price_cents?: number, declines?: boolean) => ({ id, label: id, price_cents, declines });
  const f = (options: ReturnType<typeof opt>[]) => [{ id: "p", type: "single" as const, label: "x", required: true, options }];
  it("usa o texto explícito", () => expect(eventPrice("Kart R$ 150", f([opt("a", 100)]))).toBe("Kart R$ 150"));
  it("um preço só", () => expect(eventPrice("", f([opt("a", 3400), opt("n", 0, true)]))).toBe(brl(3400)));
  it("vários preços: a partir de", () => expect(eventPrice("", f([opt("a", 15000), opt("b", 4000)]))).toBe(`A partir de ${brl(4000)}`));
  it("sem preço", () => expect(eventPrice("", f([opt("a")]))).toBeNull());
});
