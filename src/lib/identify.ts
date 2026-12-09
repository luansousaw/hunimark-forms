import { last4 } from "./phone";

export const MAX_WRONG = 5;
export const WINDOW_MS = 15 * 60 * 1000;

export interface IdentifyStore {
  getMember(id: string): Promise<{ id: string; phone: string; status: "active" | "inactive" } | null>;
  countAttempts(key: string, since: Date): Promise<number>;
  recordAttempt(keys: string[]): Promise<void>;
}

export type IdentifyResult = { ok: true } | { ok: false; reason: "wrong_digits" | "rate_limited" | "not_found" };

/** Confere os 4 últimos dígitos do celular. 5 erros por membro ou por IP em 15 min bloqueiam. */
export async function identify(
  store: IdentifyStore,
  { memberId, digits, ip }: { memberId: string; digits: string; ip: string },
): Promise<IdentifyResult> {
  const keys = [`m:${memberId}`, `ip:${ip}`];
  const since = new Date(Date.now() - WINDOW_MS);
  for (const k of keys) if ((await store.countAttempts(k, since)) >= MAX_WRONG) return { ok: false, reason: "rate_limited" };

  const member = await store.getMember(memberId);
  if (!member || member.status !== "active") return { ok: false, reason: "not_found" };

  if (digits.replace(/\D/g, "") !== last4(member.phone)) {
    await store.recordAttempt(keys);
    return { ok: false, reason: "wrong_digits" };
  }
  return { ok: true };
}
