import { NextResponse } from "next/server";
import { submitResponse } from "@/lib/respond";
import { getMemberByToken, respondStore } from "@/lib/stores";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const body = await req.json().catch(() => ({}));
  // link pessoal (?t=): identifica o membro sem precisar digitar o nome
  const member = typeof body.t === "string" ? await getMemberByToken(body.t) : null;
  const r = await submitResponse(respondStore(), {
    slug,
    name: typeof body.name === "string" ? body.name : "",
    memberId: member?.id ?? null,
    answers: typeof body.answers === "object" && body.answers ? body.answers : {},
  });
  if (!r.ok) return NextResponse.json({ error: r.message, errors: r.errors }, { status: r.status });
  return NextResponse.json(r);
}
