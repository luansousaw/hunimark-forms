import { NextResponse } from "next/server";
import { identify } from "@/lib/identify";
import { identifyStore } from "@/lib/stores";
import { clearMemberCookie, setMemberCookie } from "@/lib/member-session";

const MESSAGES = {
  wrong_digits: "Os 4 dígitos não conferem com o celular cadastrado.",
  rate_limited: "Muitas tentativas. Aguarde 15 minutos e tente de novo.",
  not_found: "Membro não encontrado.",
} as const;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (typeof body.memberId !== "string" || typeof body.digits !== "string")
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });

  const r = await identify(identifyStore(), { memberId: body.memberId, digits: body.digits, ip });
  if (!r.ok) return NextResponse.json({ error: MESSAGES[r.reason] }, { status: r.reason === "rate_limited" ? 429 : 401 });
  await setMemberCookie(body.memberId);
  return NextResponse.json({ ok: true });
}

// "Não é você?" — esquece o celular
export async function DELETE() {
  await clearMemberCookie();
  return NextResponse.json({ ok: true });
}
