import Link from "next/link";

export const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(iso));

export const pct = (n: number) => `${Math.round(n * 100)}%`;

const STATUS = {
  open: ["Aberto", "bg-hm-success/10 text-hm-success"],
  closed: ["Encerrado", "bg-hm-raised text-hm-muted"],
  draft: ["Rascunho", "bg-amber-100 text-amber-800"],
} as const;

export function StatusBadge({ status }: { status: keyof typeof STATUS }) {
  const [label, cls] = STATUS[status];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>;
}

const TONE = { navy: "text-hm-navy", success: "text-hm-success", warn: "text-amber-600", muted: "text-hm-ink" } as const;

export function StatCard({ label, value, hint, tone = "muted" }: { label: string; value: string | number; hint?: string; tone?: keyof typeof TONE }) {
  return (
    <div className="rounded-2xl border border-hm-line bg-hm-card p-4 shadow-sm">
      <p className="text-sm text-hm-muted">{label}</p>
      <p className={`mt-1 text-3xl font-semibold tabular-nums ${TONE[tone]}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-hm-muted">{hint}</p>}
    </div>
  );
}

/** Abas em pílula, no estilo do app Hunimark. */
export function PillTabs({ tabs, active }: { tabs: { key: string; label: string; count?: number; href: string }[]; active: string }) {
  return (
    <div className="flex w-full gap-1 overflow-x-auto rounded-full border border-hm-line bg-hm-raised/30 p-1 sm:inline-flex sm:w-auto" role="tablist">
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            role="tab"
            aria-selected={on}
            className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2 sm:flex-none sm:px-6 text-sm font-medium ${on ? "bg-hm-navy/15 text-hm-navy shadow-sm" : "text-hm-muted hover:text-hm-ink"}`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className={`rounded-full px-1.5 text-[11px] font-semibold ${on ? "bg-hm-navy text-white" : "bg-hm-raised text-hm-muted"}`}>{t.count}</span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-hm-raised" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-hm-navy" style={{ width: pct(value) }} />
    </div>
  );
}

export function Avatar({ name }: { name: string }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toLocaleUpperCase("pt-BR");
  return <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-hm-navy/10 text-xs font-semibold text-hm-navy">{initials}</span>;
}

export function GroupPills({ groups }: { groups: string[] }) {
  return (
    <span className="flex flex-wrap gap-1">
      {groups.map((g) => (
        <span key={g} className="rounded-full border border-hm-blue/40 bg-hm-blue/10 px-2 py-0.5 text-xs font-medium text-hm-navy">{g}</span>
      ))}
    </span>
  );
}
