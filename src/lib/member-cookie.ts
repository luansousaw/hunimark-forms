import { createHmac, timingSafeEqual } from "node:crypto";

export const MEMBER_COOKIE = "hm_member";
export const MEMBER_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function sig(id: string): string {
  const secret = process.env.MEMBER_COOKIE_SECRET;
  if (!secret) throw new Error("MEMBER_COOKIE_SECRET não configurado");
  return createHmac("sha256", secret).update(id).digest("base64url");
}

export function signMemberId(id: string): string {
  return `${id}.${sig(id)}`;
}

/** Devolve o id do membro se a assinatura confere; senão null. */
export function verifyMemberCookie(value: string | undefined): string | null {
  if (!value) return null;
  const dot = value.lastIndexOf(".");
  if (dot <= 0) return null;
  const id = value.slice(0, dot);
  const a = Buffer.from(value.slice(dot + 1));
  const b = Buffer.from(sig(id));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}
