import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-session";
import { getEventDetail } from "@/lib/admin-data";
import { toCsv } from "@/lib/csv";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const { slug } = await params;
  const data = await getEventDetail(slug);
  if (!data) return NextResponse.json({ error: "Evento não encontrado" }, { status: 404 });

  const { event, responses, stats } = data;
  const label = (fid: string, v: unknown) => {
    const f = event.fields.find((x) => x.id === fid);
    const one = (id: unknown) => f?.options?.find((o) => o.id === id)?.label ?? String(id ?? "");
    return Array.isArray(v) ? v.map(one).join(", ") : f?.options ? one(v) : String(v ?? "");
  };
  const rows = [
    ...responses.map((r) => ({
      nome: r.member?.name ?? r.guest_name,
      tipo: r.member_id ? "membro" : "convidado",
      grupos: r.member?.groups.join(", ") ?? "",
      ...Object.fromEntries(event.fields.map((f) => [f.label, label(f.id, r.answers[f.id])])),
      total: (r.total_cents / 100).toFixed(2).replace(".", ","),
      pago: r.paid ? "sim" : "não",
      respondido_em: new Date(r.updated_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }),
    })),
    ...stats.pending.map((m) => ({
      nome: m.name,
      tipo: "não respondeu",
      grupos: m.groups.join(", "),
      ...Object.fromEntries(event.fields.map((f) => [f.label, ""])),
      total: "",
      pago: "",
      respondido_em: "",
    })),
  ];
  return new NextResponse(toCsv(rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${event.slug}.csv"`,
    },
  });
}
