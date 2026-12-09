import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventDetail, memberContacts } from "@/lib/admin-data";
import { reminderMessage, whatsappLink } from "@/lib/whatsapp";
import { brl } from "@/lib/format";
import { CopyButton } from "@/components/copy-button";
import { WhatsAppIcon } from "@/components/icons";
import { Avatar, fmtDate, GroupPills, pct, PillTabs, ProgressBar, StatCard, StatusBadge } from "@/components/admin-ui";
import { linkResponse, setEventStatus, setPaid } from "../../../actions";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string; grupo?: string }> };

const nameDiffers = (a: string, b: string) => a.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim() !== b.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export default async function EventAdminPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { tab = "faltam", grupo } = await searchParams;
  const data = await getEventDetail(slug);
  if (!data) notFound();
  const { event, responses, members, stats } = data;

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const link = `${site}/e/${event.slug}`;
  const optionLabel = (fid: string, oid: unknown) => event.fields.find((f) => f.id === fid)?.options?.find((o) => o.id === oid)?.label ?? String(oid ?? "—");
  const describe = (answers: Record<string, unknown>) =>
    event.fields
      .map((f) => {
        const v = answers[f.id];
        if (v === undefined) return null;
        return f.options ? (Array.isArray(v) ? v.map((x) => optionLabel(f.id, x)).join(", ") : optionLabel(f.id, v)) : String(v);
      })
      .filter(Boolean)
      .join(" · ");

  const groups = [...new Set(members.flatMap((m) => m.groups))].sort();
  const pending = grupo ? stats.pending.filter((m) => m.groups.includes(grupo)) : stats.pending;
  const contacts = tab === "faltam" ? await memberContacts(pending.map((m) => m.id)) : new Map<string, { token: string; phone: string | null }>();
  const memberRows = responses.filter((r) => r.member_id);
  const guestRows = responses.filter((r) => !r.member_id);
  const href = (t: string, g = grupo) => `?tab=${t}${g ? `&grupo=${encodeURIComponent(g)}` : ""}`;

  return (
    <>
      <Link href="/admin" className="text-sm text-hm-navy hover:underline">← Eventos</Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold">{event.title}</h1>
            <StatusBadge status={event.status} />
          </div>
          <p className="mt-1 text-sm text-hm-muted">{fmtDate(event.starts_at)} · {event.location}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={link} label="Copiar link do formulário" />
          <a href={`/admin/imprimir/${event.slug}?lista=confirmados`} target="_blank" className="rounded-full border border-hm-line bg-white px-4 py-2 text-sm font-medium text-hm-navy hover:bg-hm-raised">PDF confirmados</a>
          <a href={`/admin/imprimir/${event.slug}?lista=completa`} target="_blank" className="rounded-full border border-hm-line bg-white px-4 py-2 text-sm font-medium text-hm-navy hover:bg-hm-raised">PDF lista completa</a>
          <a href={`/admin/e/${event.slug}/csv`} className="rounded-full border border-hm-line bg-white px-4 py-2 text-sm font-medium text-hm-navy hover:bg-hm-raised">Exportar CSV</a>
          {event.status !== "draft" && (
            <form action={setEventStatus.bind(null, event.slug, event.status === "open" ? "closed" : "open")}>
              <button className="rounded-full bg-hm-navy px-4 py-2 text-sm font-semibold text-white">
                {event.status === "open" ? "Encerrar respostas" : "Reabrir respostas"}
              </button>
            </form>
          )}
        </div>
      </div>

      <section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Confirmados" value={stats.confirmed} tone="success" />
        <StatCard label="Não vão" value={stats.declined} />
        <StatCard label="Faltam responder" value={stats.pending.length} hint={`${pct(stats.responseRate)} responderam`} tone="warn" />
        <StatCard label="Convidados" value={stats.guests} />
        <StatCard label="Previsto" value={brl(stats.expected_cents)} hint={`${brl(stats.paid_cents)} pago`} tone="navy" />
      </section>
      <div className="mt-3"><ProgressBar value={stats.responseRate} /></div>

      <section className="mt-6 rounded-2xl border border-hm-line bg-hm-card p-5">
        <h2 className="font-semibold">Respostas por opção</h2>
        {event.fields.filter((f) => f.options).map((f) => (
          <div key={f.id} className="mt-3">
            <p className="text-sm text-hm-muted">{f.label}</p>
            <ul className="mt-2 grid gap-1.5">
              {f.options!.map((o) => {
                const n = stats.byOption[`${f.id}:${o.id}`] ?? 0;
                const max = Math.max(1, ...f.options!.map((x) => stats.byOption[`${f.id}:${x.id}`] ?? 0));
                return (
                  <li key={o.id} className="relative flex items-center justify-between overflow-hidden rounded-xl bg-hm-raised/60 px-3 py-2 text-sm">
                    <span aria-hidden className="absolute inset-y-0 left-0 bg-hm-blue/20" style={{ width: `${(n / max) * 100}%` }} />
                    <span className="relative">{o.label}</span>
                    <span className="relative font-semibold tabular-nums">{n}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>

      <div className="mt-6">
        <PillTabs
          active={tab}
          tabs={[
            { key: "faltam", label: "Faltam", count: stats.pending.length, href: href("faltam") },
            { key: "respostas", label: "Membros", count: memberRows.length, href: href("respostas") },
            { key: "convidados", label: "Sem vínculo", count: guestRows.length, href: href("convidados") },
          ]}
        />
      </div>

      {tab === "faltam" && (
        <section className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={href("faltam", "")} className={`rounded-full px-3 py-1.5 text-sm ${!grupo ? "bg-hm-navy text-white" : "border border-hm-line bg-white"}`}>Todos</Link>
            {groups.map((g) => (
              <Link key={g} href={href("faltam", g)} className={`rounded-full px-3 py-1.5 text-sm ${grupo === g ? "bg-hm-navy text-white" : "border border-hm-line bg-white"}`}>{g}</Link>
            ))}
            <span className="flex-1" />
            <CopyButton text={pending.map((m) => m.name).join("\n")} label="Copiar nomes" />
            <CopyButton text={pending.map((m) => `${m.name}: ${link}?t=${contacts.get(m.id)?.token ?? ""}`).join("\n")} label="Copiar links pessoais" />
          </div>
          <ul className="mt-3 divide-y divide-hm-line/60 rounded-2xl border border-hm-line bg-hm-card">
            {pending.length === 0 && <li className="p-5 text-center text-hm-muted">Todo mundo respondeu 🎉</li>}
            {pending.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="flex min-w-0 items-center gap-3"><Avatar name={m.name} /><span className="truncate">{m.name}</span></span>
                <span className="flex shrink-0 items-center gap-3">
                  <span className="hidden sm:block"><GroupPills groups={m.groups} /></span>
                  {contacts.get(m.id)?.phone && (
                    <a
                      href={whatsappLink(
                        contacts.get(m.id)!.phone!,
                        reminderMessage({ name: m.name, title: event.title, startsAt: event.starts_at, location: event.location, link: `${link}?t=${contacts.get(m.id)!.token}` }),
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Chamar ${m.name} no WhatsApp`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-hm-success px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                    >
                      <WhatsAppIcon /> WhatsApp
                    </a>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(tab === "respostas" || tab === "convidados") && (
        <section className="mt-4 overflow-x-auto rounded-2xl border border-hm-line bg-hm-card">
          <table className="w-full text-sm">
            <thead className="text-left text-hm-muted">
              <tr className="border-b border-hm-line">
                <th className="px-4 py-3 font-medium">Nome</th>
                <th className="px-4 py-3 font-medium">Resposta</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 text-center font-medium">Pago</th>
              </tr>
            </thead>
            <tbody>
              {(tab === "respostas" ? memberRows : guestRows).map((r) => (
                <tr key={r.id} className="border-b border-hm-line/50 last:border-0">
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-3">
                      <Avatar name={r.member?.name ?? r.guest_name ?? "?"} />
                      <span>
                        {r.member?.name ?? r.guest_name}
                        <span className="block text-xs text-hm-muted">
                          {r.member ? (
                            <>
                              {r.member.groups.join(" · ")}
                              {r.typed_name && nameDiffers(r.typed_name, r.member.name) && <> · digitou “{r.typed_name}”</>}
                            </>
                          ) : (
                            "Sem correspondência na lista de membros"
                          )}
                        </span>
                      </span>
                    </span>
                    {!r.member_id && (
                      <form action={linkResponse} className="mt-2 flex items-center gap-2">
                        <input type="hidden" name="response" value={r.id} />
                        <input type="hidden" name="slug" value={event.slug} />
                        <select name="member" required aria-label={`Vincular ${r.guest_name} a um membro`} className="max-w-48 rounded-lg border border-hm-line bg-white px-2 py-1 text-xs">
                          <option value="">Vincular a um membro…</option>
                          {members.map((m) => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </select>
                        <button className="rounded-full border border-hm-navy px-3 py-1 text-xs font-medium text-hm-navy hover:bg-hm-navy/10">Vincular</button>
                      </form>
                    )}
                  </td>
                  <td className="px-4 py-3">{describe(r.answers)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{brl(r.total_cents)}</td>
                  <td className="px-4 py-3 text-center">
                    <form action={setPaid.bind(null, r.id, !r.paid, event.slug)}>
                      <button
                        aria-label={r.paid ? "Marcar como não pago" : "Marcar como pago"}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${r.paid ? "bg-hm-success/10 text-hm-success" : "border border-hm-line text-hm-muted"}`}
                      >
                        {r.paid ? "Pago ✓" : "Não pago"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
              {(tab === "respostas" ? memberRows : guestRows).length === 0 && (
                <tr><td colSpan={4} className="p-5 text-center text-hm-muted">Nenhuma resposta ainda.</td></tr>
              )}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
