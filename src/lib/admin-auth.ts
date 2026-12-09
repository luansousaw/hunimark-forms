import { createHmac, timingSafeEqual } from "node:crypto";

// Admin entra com ADMIN_PASSWORD (sem Supabase Auth: o projeto Supabase é compartilhado com outros sistemas).
export const ADMIN_COOKIE = "hm_admin";
export const ADMIN_SESSION_DAYS = 30;

const hmac = (s: string) =>
  createHmac("sha256", process.env.MEMBER_COOKIE_SECRET ?? "").update(`admin:${s}`).digest("base64url");

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkAdminPassword(input: string): boolean {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || !input) return false;
  return safeEqual(hmac(input), hmac(pw));
}

export function signAdminSession(issuedAt: number): string {
  return `${issuedAt}.${hmac(String(issuedAt))}`;
}

export function verifyAdminSession(value: string | undefined): boolean {
  if (!value || !process.env.MEMBER_COOKIE_SECRET) return false;
  const [ts, sig] = value.split(".");
  if (!ts || !sig || !safeEqual(sig, hmac(ts))) return false;
  const age = Date.now() - Number(ts);
  return age >= 0 && age < ADMIN_SESSION_DAYS * 86400e3;
}
