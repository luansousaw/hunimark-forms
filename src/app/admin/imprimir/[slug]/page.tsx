import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-session";
import { getEventDetail } from "@/lib/admin-data";
import { buildRoster, type RosterStatus } from "@/lib/roster";
import { brl } from "@/lib/format";
import { PrintButton } from "@/components/print-button";

export const dynamic = "force-dynamic";

const TAG: Record<RosterStatus, [string, string]> = {
  confirmado: ["Confirmado", "border-green-600 text-green-700"],
  nao_vai: ["Não vai", "border-gray-400 text-gray-600"],
  nao_confirmou: ["Não confirmado", "border-amber-600 bg-amber-50 text-amber-700"],
};

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ lista?: string }> };

export default async function PrintPage({ params, searchParams }: Props) {
  await requireAdmin();
  const { slug } = await params;
  const { lista } = await searchParams;
  const full = lista === "completa";
  const data = await getEventDetail(slug);
  if (!data) notFound();
  const { event, responses, members, stats } = data;

  const all = buildRoster(event.fields, members, responses);
  const rows = full ? all : all.filter((r) => r.status === "confirmado");
  const when = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(event.starts_at));
  const total = rows.reduce((s, r) => s + r.total_cents, 0);
  const paid = rows.filter((r) => r.paid).reduce((s, r) => s + r.total_cents, 0);

  return (
    <div className="min-h-screen bg-white text-black print:min-h-0">
      <div className="mx-auto max-w-5xl px-6 py-6 print:max-w-none print:p-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href={`/admin/e/${event.slug}`} className="text-sm text-hm-navy hover:underline">← Voltar ao evento</Link>
          <div className="flex gap-2">
            <Link href={`?lista=${full ? "confirmados" : "completa"}`} className="rounded-full border border-hm-line px-4 py-2 text-sm font-medium text-hm-navy hover:bg-hm-raised">
              Ver {full ? "só confirmados" : "lista completa"}
            </Link>
            <PrintButton />
          </div>
        </div>

        <header className="flex items-start justify-between gap-4 border-b-2 border-hm-blue pb-4">
          <div>
            <h1 className="text-2xl font-bold">{event.title}</h1>
            <p className="mt-1 text-sm first-letter:uppercase">{when}</p>
            {event.location && <p className="text-sm">{event.location}</p>}
            <p className="mt-2 text-sm font-semibold">{full ? "Lista completa" : "Lista de confirmados"}</p>
          </div>
          <Image src="/hunimark-logo.png" alt="Hunimark" width={200} height={80} className="h-14 w-auto" />
        </header>

        <p className="mt-3 text-sm text-gray-700">
          Confirmados: <b>{stats.confirmed}</b> · Não vão: <b>{stats.declined}</b> · Não confirmaram: <b>{stats.pending.length}</b> · Convidados: <b>{stats.guests}</b>
        </p>

        <table className="mt-4 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b-2 border-black text-left">
              <th className="w-8 py-2 pr-2 font-semibold">#</th>
              <th className="py-2 pr-2 font-semibold">Nome</th>
              <th className="py-2 pr-2 font-semibold">Grupo</th>
              {event.fields.map((f) => (
                <th key={f.id} className="py-2 pr-2 font-semibold">{f.label}</th>
              ))}
              <th className="py-2 pr-2 text-right font-semibold">Valor</th>
              {full && <th className="py-2 pr-2 font-semibold">Situação</th>}
              <th className="w-16 py-2 text-center font-semibold">Presente</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={`${r.name}-${i}`} className="break-inside-avoid border-b border-gray-300">
                <td className="py-2 pr-2 text-gray-500">{i + 1}</td>
                <td className="py-2 pr-2 font-medium">
                  {r.name}
                  {r.kind === "convidado" && <span className="ml-1 text-xs font-normal text-gray-500">(convidado)</span>}
                </td>
                <td className="py-2 pr-2">{r.groups.join(", ")}</td>
                {r.answers.map((a, j) => (
                  <td key={j} className="py-2 pr-2">{a}</td>
                ))}
                <td className="py-2 pr-2 text-right tabular-nums">
                  {r.status === "confirmado" ? <>{brl(r.total_cents)}{r.paid && <span className="block text-xs text-green-700">pago</span>}</> : ""}
                </td>
                {full && (
                  <td className="py-2 pr-2">
                    <span className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold ${TAG[r.status][1]}`}>{TAG[r.status][0]}</span>
                  </td>
                )}
                <td className="py-2 text-center">{r.status === "confirmado" ? <span className="inline-block size-4 rounded border border-black" /> : ""}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={5 + event.fields.length} className="py-8 text-center text-gray-500">Ninguém nesta lista ainda.</td></tr>
            )}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-black font-semibold">
                <td colSpan={3 + event.fields.length} className="py-2">Total ({rows.filter((r) => r.status === "confirmado").length} confirmados)</td>
                <td className="py-2 pr-2 text-right tabular-nums">{brl(total)}<span className="block text-xs font-normal text-gray-600">{brl(paid)} pago</span></td>
                <td colSpan={full ? 2 : 1} />
              </tr>
            </tfoot>
          )}
        </table>

        <p className="mt-6 text-xs text-gray-500">Gerado em {new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date())}</p>
      </div>
    </div>
  );
}
