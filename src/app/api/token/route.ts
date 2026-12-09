import { NextResponse } from "next/server";
import { getMemberByToken } from "@/lib/stores";
import { setMemberCookie } from "@/lib/member-session";

// Link pessoal: /e/<slug>?t=<token> redireciona para cá, que grava o cookie e volta sem o token na URL.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const slug = url.searchParams.get("slug") ?? "";
  const token = url.searchParams.get("t") ?? "";
  const back = new URL(`/e/${encodeURIComponent(slug)}`, url.origin);
  if (/^[a-f0-9]{24}$/.test(token)) {
    const member = await getMemberByToken(token);
    if (member) await setMemberCookie(member.id);
  }
  return NextResponse.redirect(back);
}
