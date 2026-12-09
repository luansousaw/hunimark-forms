import { NextResponse } from "next/server";
import { submitResponse } from "@/lib/respond";
import { getActiveMember, respondStore } from "@/lib/stores";
import { currentMemberId } from "@/lib/member-session";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const body = await req.json().catch(() => ({}));
  const cookieId = await currentMemberId();
  // cookie de membro que virou inativo não vale
  const memberId = cookieId && (await getActiveMember(cookieId)) ? cookieId : null;
  const r = await submitResponse(respondStore(), {
    slug,
    memberId,
    guest: memberId ? undefined : body.guest,
    answers: typeof body.answers === "object" && body.answers ? body.answers : {},
  });
  if (!r.ok) return NextResponse.json({ error: r.message, errors: r.errors }, { status: r.status });
  return NextResponse.json(r);
}
