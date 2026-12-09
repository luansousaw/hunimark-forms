import Link from "next/link";
import { listEventsWithStats } from "@/lib/admin-data";
import { brl } from "@/components/field-input";
import { fmtDate, pct, ProgressBar, StatusBadge } from "@/components/admin-ui";

export default async function EventsPage() {
  const items = await listEventsWithStats();
  return (
    <>
      <h1 className="text-2xl font-semibold">Eventos</h1>
      <p className="mt-1 text-sm text-hm-muted">Novos eventos são criados pelo Claude com <code>/criar-evento</code>.</p>

      {items.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-hm-line p-8 text-center text-hm-muted">Nenhum evento ainda.</p>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {items.map(({ event, stats }) => (
            <li key={event.id}>
              <Link
                href={`/admin/e/${event.slug}`}
                className="block rounded-2xl border border-hm-blue bg-hm-dark p-5 text-white shadow-hm-glow transition hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold leading-tight">{event.title}</h2>
                  <StatusBadge status={event.status} />
                </div>
                <p className="mt-1 text-sm text-white/70">{fmtDate(event.starts_at)} · {event.location}</p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
                  <div><p className="text-xl font-semibold tabular-nums">{stats.confirmed}</p><p className="text-white/60">vão</p></div>
                  <div><p className="text-xl font-semibold tabular-nums">{stats.pending.length}</p><p className="text-white/60">faltam</p></div>
                  <div><p className="text-xl font-semibold tabular-nums">{brl(stats.expected_cents)}</p><p className="text-white/60">previsto</p></div>
                </div>
                <div className="mt-4 [&_div[role=progressbar]]:bg-white/15 [&_div[role=progressbar]>div]:bg-hm-blue">
                  <ProgressBar value={stats.responseRate} />
                  <p className="mt-1 text-xs text-white/60">{pct(stats.responseRate)} dos membros responderam</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
