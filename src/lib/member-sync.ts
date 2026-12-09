import { nameKey } from "./name-match";
import { normalizePhone } from "./phone";

export type ExistingMember = {
  id: string;
  phone: string | null;
  name: string;
  groups: string[];
  status: "active" | "inactive";
};
/** Linha vinda de qualquer fonte (WhatsApp, planilha, outro sistema). Só o nome é obrigatório. */
export type IncomingMember = { name: string; phone?: string | null; group?: string | null };
export type MemberUpsert = { id?: string; phone: string | null; name: string; groups: string[]; status: "active" };

export type SyncPlan = {
  upserts: MemberUpsert[];
  deactivate: string[];
  report: { added: string[]; left: string[]; regrouped: string[]; invalid: string[]; noPhone: string[] };
  deactivateRatio: number;
};

/**
 * Compara membros do banco com a lista recebida. Nunca apaga: quem sumiu vira inativo (a menos que `deactivateMissing` seja false).
 * Identidade: telefone quando existe; senão o nome (sem acento/caixa). Nome já cadastrado sem telefone ganha o telefone quando ele aparece.
 */
export function planSync(existing: ExistingMember[], incoming: IncomingMember[], opts: { deactivateMissing?: boolean } = {}): SyncPlan {
  const deactivateMissing = opts.deactivateMissing ?? true;
  const invalid: string[] = [];
  const merged = new Map<string, { name: string; phone: string | null; groups: Set<string> }>();

  for (const row of incoming) {
    const name = (row.name ?? "").trim();
    if (!name) continue;
    const raw = (row.phone ?? "").toString().trim();
    const phone = raw ? normalizePhone(raw) : null;
    if (raw && !phone) invalid.push(`${name} (${raw})`);
    const key = phone ? `p:${phone}` : `n:${nameKey(name)}`;
    const cur = merged.get(key) ?? { name, phone, groups: new Set<string>() };
    if (row.group?.trim()) cur.groups.add(row.group.trim());
    merged.set(key, cur);
  }

  const byPhone = new Map(existing.filter((e) => e.phone).map((e) => [e.phone!, e]));
  const byName = new Map<string, ExistingMember[]>();
  for (const e of existing) byName.set(nameKey(e.name), [...(byName.get(nameKey(e.name)) ?? []), e]);

  const kept = new Set<string>();
  const upserts: MemberUpsert[] = [];
  const added: string[] = [];
  const regrouped: string[] = [];

  for (const { name, phone, groups } of merged.values()) {
    let prev = phone ? byPhone.get(phone) : undefined;
    if (!prev) {
      // mesmo nome já cadastrado: usa se for único e (sem telefone ou a linha nova não tem telefone)
      const same = (byName.get(nameKey(name)) ?? []).filter((e) => !kept.has(e.id));
      if (same.length === 1 && (!same[0].phone || !phone)) prev = same[0];
    }
    if (prev) kept.add(prev.id);
    const g = [...groups].sort();
    const finalName = prev?.name ?? name;
    upserts.push({ id: prev?.id, phone: phone ?? prev?.phone ?? null, name: finalName, groups: g, status: "active" });
    if (!prev || prev.status === "inactive") added.push(finalName);
    else if (g.length && [...prev.groups].sort().join("|") !== g.join("|")) regrouped.push(finalName);
  }

  const activeExisting = existing.filter((e) => e.status === "active");
  const gone = deactivateMissing ? activeExisting.filter((e) => !kept.has(e.id)) : [];

  return {
    upserts,
    deactivate: gone.map((e) => e.id),
    report: {
      added,
      left: gone.map((e) => e.name),
      regrouped,
      invalid,
      noPhone: upserts.filter((u) => !u.phone).map((u) => u.name),
    },
    deactivateRatio: activeExisting.length ? gone.length / activeExisting.length : 0,
  };
}
