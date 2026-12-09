import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";

// Pública: devolve só id, nome e grupos de membros ativos. Nunca telefone.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json([]);
  const { data, error } = await supabaseAdmin().rpc("hm_search_members", { q: q.slice(0, 60) });
  if (error) return NextResponse.json({ error: "Erro na busca" }, { status: 500 });
  return NextResponse.json((data ?? []).map((m: { id: string; name: string; groups: string[] }) => ({ id: m.id, name: m.name, groups: m.groups })));
}
