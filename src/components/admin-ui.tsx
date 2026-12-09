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

export function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-2xl border border-hm-line bg-hm-card p-4">
      <p className="text-sm text-hm-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-hm-muted">{hint}</p>}
    </div>
  );
}

/** Abas em pílula, no estilo do app Hunimark. */
export function PillTabs({ tabs, active }: { tabs: { key: string; label: string; count?: number; href: string }[]; active: string }) {
  return (
    <div className="flex w-full gap-1 overflow-x-auto rounded-full border border-hm-line bg-hm-raised/30 p-1" role="tablist">
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            role="tab"
            aria-selected={on}
            className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ${on ? "bg-hm-navy/15 text-hm-navy shadow-sm" : "text-hm-muted hover:text-hm-ink"}`}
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
