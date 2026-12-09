import "server-only";
import { supabaseAdmin } from "./supabase/server";
import { requireAdmin } from "./admin-session";
import { demo, isDemo } from "./demo";

// Toda função exportada daqui checa o admin: o layout sozinho não protege (páginas renderizam em paralelo ao layout).
import { eventStats, type StatsMember, type StatsResponse } from "./event-stats";
import type { Field } from "./event-spec";

export type AdminEvent = {
  id: string;
  slug: string;
  title: string;
  starts_at: string;
  location: string;
  status: "draft" | "open" | "closed";
  closes_at: string | null;
  fields: Field[];
};

export type AdminResponse = StatsResponse & {
  id: string;
  typed_name: string | null;
  updated_at: string;
  member: { name: string; groups: string[] } | null;
};

async function activeMembers(): Promise<StatsMember[]> {
  if (isDemo()) return demo().members.filter((m) => m.status === "active").sort((a, b) => a.name.localeCompare(b.name)).map(({ id, name, groups }) => ({ id, name, groups }));
  const { data, error } = await supabaseAdmin().from("hm_members").select("id, name, groups").eq("status", "active").order("name");
  if (error) throw error;
  return data;
}

export async function listEventsWithStats() {
  await requireAdmin();
  if (isDemo()) {
    const members = await activeMembers();
    return (demo().events as unknown as AdminEvent[]).map((ev) => ({ event: ev, stats: eventStats(members, demo().responses.filter((r) => r.event_id === ev.id), ev.fields) }));
  }
  const db = supabaseAdmin();
  const [{ data: events, error: e1 }, { data: responses, error: e2 }, members] = await Promise.all([
    db.from("hm_events").select("id, slug, title, starts_at, location, status, closes_at, fields").order("starts_at", { ascending: false }),
    db.from("hm_responses").select("event_id, member_id, guest_name, answers, total_cents, paid"),
    activeMembers(),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  return (events as AdminEvent[]).map((ev) => ({
    event: ev,
    stats: eventStats(members, responses.filter((r) => r.event_id === ev.id), ev.fields),
  }));
}

export async function getEventDetail(slug: string) {
  await requireAdmin();
  if (isDemo()) {
    const d = demo();
    const event = d.events.find((e) => e.slug === slug) as unknown as AdminEvent | undefined;
    if (!event) return null;
    const members = await activeMembers();
    const rows = d.responses
      .filter((r) => r.event_id === event.id)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .map((r) => { const m = d.members.find((x) => x.id === r.member_id); return { ...r, member: m ? { name: m.name, groups: m.groups } : null }; }) as AdminResponse[];
    return { event, responses: rows, members, stats: eventStats(members, rows, event.fields) };
  }
  const db = supabaseAdmin();
  const { data: event, error } = await db.from("hm_events").select("*").eq("slug", slug).maybeSingle();
  if (error) throw error;
  if (!event) return null;
  const [{ data: responses, error: e2 }, members] = await Promise.all([
    db
      .from("hm_responses")
      .select("id, member_id, guest_name, typed_name, answers, total_cents, paid, updated_at, member:hm_members(name, groups)")
      .eq("event_id", event.id)
      .order("updated_at", { ascending: false }),
    activeMembers(),
  ]);
  if (e2) throw e2;
  const rows = responses as unknown as AdminResponse[];
  return { event: event as AdminEvent, responses: rows, members, stats: eventStats(members, rows, event.fields) };
}

export async function listMembers() {
  await requireAdmin();
  if (isDemo()) return [...demo().members].sort((a, b) => a.status.localeCompare(b.status) || a.name.localeCompare(b.name));
  const { data, error } = await supabaseAdmin()
    .from("hm_members")
    .select("id, name, phone, groups, status, personal_token, last_synced_at")
    .order("status")
    .order("name");
  if (error) throw error;
  return data as { id: string; name: string; phone: string | null; groups: string[]; status: string; personal_token: string; last_synced_at: string | null }[];
}

/** Token do link pessoal e telefone (só para montar links; o telefone não é exibido) de cada membro. */
export async function memberContacts(ids: string[]) {
  await requireAdmin();
  if (!ids.length) return new Map<string, { token: string; phone: string | null }>();
  if (isDemo()) return new Map(demo().members.filter((m) => ids.includes(m.id)).map((m) => [m.id, { token: m.personal_token, phone: m.phone }]));
  const { data, error } = await supabaseAdmin().from("hm_members").select("id, personal_token, phone").in("id", ids);
  if (error) throw error;
  return new Map(data.map((m) => [m.id as string, { token: m.personal_token as string, phone: m.phone as string | null }]));
}
