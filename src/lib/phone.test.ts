import { describe, expect, it } from "vitest";
import { last4, normalizePhone } from "./phone";

describe("normalizePhone", () => {
  it("formato WhatsApp com DDI", () => expect(normalizePhone("+55 12 99999-8888")).toBe("+5512999998888"));
  it("celular BR sem o 9 ganha o 9", () => expect(normalizePhone("(12) 9999-8888")).toBe("+5512999998888"));
  it("BR sem DDI com 9", () => expect(normalizePhone("41 98888-7777")).toBe("+5541988887777"));
  it("BR com 55 sem +", () => expect(normalizePhone("5541988887777")).toBe("+5541988887777"));
  it("BR antigo com DDI sem 9", () => expect(normalizePhone("+55 41 8888-7777")).toBe("+5541988887777"));
  it("estrangeiro", () => expect(normalizePhone("+1 415 555 0100")).toBe("+14155550100"));
  it("lixo", () => expect(normalizePhone("abc")).toBeNull());
  it("curto demais", () => expect(normalizePhone("12345")).toBeNull());
});

describe("last4", () => {
  it("4 finais", () => expect(last4("+5512999998888")).toBe("8888"));
});
