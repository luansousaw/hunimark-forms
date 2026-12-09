import { describe, expect, it } from "vitest";
import { reminderMessage, whatsappLink } from "./whatsapp";

describe("whatsappLink", () => {
  it("usa só dígitos do telefone e codifica a mensagem", () => {
    expect(whatsappLink("+5541988881111", "Olá! Tudo bem?")).toBe("https://wa.me/5541988881111?text=Ol%C3%A1!%20Tudo%20bem%3F");
  });
});

describe("reminderMessage", () => {
  const base = { name: "Ana Maria Teste", title: "Kart | Última etapa do ano", startsAt: "2026-12-12T17:00:00-03:00", location: "Kart Park São José dos Pinhais", link: "https://x.com/e/kart?t=abc" };
  it("cumprimenta pelo primeiro nome e traz evento, data, local e link", () => {
    const m = reminderMessage(base);
    expect(m).toContain("Olá, Ana!");
    expect(m).toContain("Kart | Última etapa do ano");
    expect(m).toContain("Data: Sábado, 12 de dezembro às 17:00");
    expect(m).toContain("Kart Park São José dos Pinhais");
    expect(m).toContain("Você consegue comparecer?");
    expect(m).toContain("https://x.com/e/kart?t=abc");
  });
  it("sem local não deixa espaço vazio", () => {
    expect(reminderMessage({ ...base, location: "" })).not.toContain("Local:");
  });
});
