import { describe, expect, it } from "vitest";
import { identify, type IdentifyStore } from "./identify";

function fakeStore(members: { id: string; phone: string; status: "active" | "inactive" }[]): IdentifyStore & { attempts: { key: string; at: Date }[] } {
  const attempts: { key: string; at: Date }[] = [];
  return {
    attempts,
    getMember: async (id) => members.find((m) => m.id === id) ?? null,
    countAttempts: async (key, since) => attempts.filter((a) => a.key === key && a.at >= since).length,
    recordAttempt: async (keys) => { for (const key of keys) attempts.push({ key, at: new Date() }); },
  };
}

const joaoA = { id: "a", phone: "+5541988881111", status: "active" as const };
const joaoB = { id: "b", phone: "+5541988882222", status: "active" as const };

describe("identify", () => {
  it("dígitos certos", async () =>
    expect(await identify(fakeStore([joaoA]), { memberId: "a", digits: "1111", ip: "1.1.1.1" })).toEqual({ ok: true }));

  it("dígitos errados registram tentativa", async () => {
    const s = fakeStore([joaoA]);
    expect(await identify(s, { memberId: "a", digits: "9999", ip: "1.1.1.1" })).toEqual({ ok: false, reason: "wrong_digits" });
    expect(s.attempts.map((a) => a.key)).toEqual(["m:a", "ip:1.1.1.1"]);
  });

  it("homônimos: dígitos de um não valem para o outro", async () =>
    expect(await identify(fakeStore([joaoA, joaoB]), { memberId: "b", digits: "1111", ip: "1.1.1.1" })).toMatchObject({ ok: false }));

  it("membro inexistente ou inativo", async () => {
    expect(await identify(fakeStore([]), { memberId: "x", digits: "1111", ip: "1" })).toEqual({ ok: false, reason: "not_found" });
    expect(await identify(fakeStore([{ ...joaoA, status: "inactive" }]), { memberId: "a", digits: "1111", ip: "1" })).toEqual({
      ok: false,
      reason: "not_found",
    });
  });

  it("5 erros em 15 min bloqueiam até a certa", async () => {
    const s = fakeStore([joaoA]);
    for (let i = 0; i < 5; i++) await identify(s, { memberId: "a", digits: "0000", ip: `ip${i}` });
    expect(await identify(s, { memberId: "a", digits: "1111", ip: "novo" })).toEqual({ ok: false, reason: "rate_limited" });
  });

  it("5 erros do mesmo IP bloqueiam outro membro", async () => {
    const s = fakeStore([joaoA, joaoB]);
    for (let i = 0; i < 5; i++) await identify(s, { memberId: "a", digits: "0000", ip: "mesmo" });
    expect(await identify(s, { memberId: "b", digits: "2222", ip: "mesmo" })).toEqual({ ok: false, reason: "rate_limited" });
  });
});
