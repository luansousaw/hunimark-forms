import { normalizePhone } from "./phone";

export type ExistingMember = {
  id: string;
  phone: string;
  name: string;
  groups: string[];
  status: "active" | "inactive";
};
export type IncomingMember = { name: string; phone: string; group: string };
export type MemberUpsert = { phone: string; name: string; groups: string[]; status: "active" };

export type SyncPlan = {
  upserts: MemberUpsert[];
  deactivate: string[];
  report: { added: string[]; left: string[]; regrouped: string[]; invalid: string[] };
  deactivateRatio: number;
};

/** Compara membros do banco com o que foi lido nos grupos. Nunca apaga: quem sumiu vira inativo. */
export function planSync(existing: ExistingMember[], incoming: IncomingMember[]): SyncPlan {
  const invalid: string[] = [];
  const seen = new Map<string, { name: string; groups: Set<string> }>();

  for (const row of incoming) {
    const phone = normalizePhone(row.phone);
    if (!phone) { invalid.push(`${row.name} (${row.phone})`); continue; }
    const cur = seen.get(phone) ?? { name: row.name.trim(), groups: new Set<string>() };
    cur.groups.add(row.group.trim());
    seen.set(phone, cur);
  }

  const byPhone = new Map(existing.map((e) => [e.phone, e]));
  const upserts: MemberUpsert[] = [];
  const added: string[] = [];
  const regrouped: string[] = [];

  for (const [phone, { name, groups }] of seen) {
    const prev = byPhone.get(phone);
    const g = [...groups].sort();
    const finalName = prev?.name ?? name;
    upserts.push({ phone, name: finalName, groups: g, status: "active" });
    if (!prev || prev.status === "inactive") added.push(finalName);
    else if ([...prev.groups].sort().join("|") !== g.join("|")) regrouped.push(finalName);
  }

  const activeExisting = existing.filter((e) => e.status === "active");
  const gone = activeExisting.filter((e) => !seen.has(e.phone));

  return {
    upserts,
    deactivate: gone.map((e) => e.id),
    report: { added, left: gone.map((e) => e.name), regrouped, invalid },
    deactivateRatio: activeExisting.length ? gone.length / activeExisting.length : 0,
  };
}
