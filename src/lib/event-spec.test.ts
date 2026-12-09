import { describe, expect, it } from "vitest";
import { EventSpecSchema } from "./event-spec";

const validSpec = {
  slug: "kart-dez-2026",
  title: "Kart | última etapa do ano",
  description: "Horário 17h",
  starts_at: "2026-12-12T17:00:00-03:00",
  location: "Kart Park São José dos Pinhais",
  status: "open",
  fields: [
    { id: "p", type: "single", label: "Vai?", required: true, options: [{ id: "sim", label: "Sim", price_cents: 100 }] },
  ],
};

describe("EventSpecSchema", () => {
  it("aceita spec válida", () => expect(EventSpecSchema.safeParse(validSpec).success).toBe(true));
  it("single sem options falha", () =>
    expect(
      EventSpecSchema.safeParse({ ...validSpec, fields: [{ id: "a", type: "single", label: "x", required: true }] })
        .success,
    ).toBe(false));
  it("slug inválido falha", () => expect(EventSpecSchema.safeParse({ ...validSpec, slug: "Kart Dez" }).success).toBe(false));
  it("ids de campo repetidos falham", () =>
    expect(
      EventSpecSchema.safeParse({
        ...validSpec,
        fields: [validSpec.fields[0], validSpec.fields[0]],
      }).success,
    ).toBe(false));
});
