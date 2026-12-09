import "server-only";
import { supabaseAdmin } from "./supabase/server";
import type { AttemptStore } from "./rate-limit";
import type { RespondStore, StoredEvent } from "./respond";
import { demo, demoUpsertResponse, isDemo } from "./demo";

export function attemptStore(): AttemptStore {
  if (isDemo()) return { countAttempts: async () => 0, recordAttempt: async () => {} };
  const db = supabaseAdmin();
  return {
    async countAttempts(key, since) {
      const { count, error } = await db
        .from("hm_identify_attempts")
        .select("id", { count: "exact", head: true })
        .eq("key", key)
        .gte("at", since.toISOString());
      if (error) throw error;
      return count ?? 0;
    },
    async recordAttempt(keys) {
      const { error } = await db.from("hm_identify_attempts").insert(keys.map((key) => ({ key })));
      if (error) throw error;
    },
  };
}

export type EventRow = StoredEvent & { title: string; description: string; starts_at: string; location: string; cover_url: string | null; subtitle: string; price_label: string };

export async function getEventBySlug(slug: string): Promise<EventRow | null> {
  if (isDemo()) return (demo().events.find((e) => e.slug === slug) ?? null) as EventRow | null;
  const { data, error } = await supabaseAdmin().from("hm_events").select("*").eq("slug", slug).maybeSingle();
  if (error) throw error;
  return data as EventRow | null;
}

export async function getMemberByToken(token: string) {
  if (!/^[a-f0-9]{24}$/.test(token)) return null;
  if (isDemo()) { const m = demo().members.find((x) => x.personal_token === token && x.status === "active"); return m ? { id: m.id, name: m.name } : null; }
  const { data, error } = await supabaseAdmin()
    .from("hm_members")
    .select("id, name")
    .eq("personal_token", token)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function respondStore(): RespondStore {
  if (isDemo())
    return {
      getEvent: getEventBySlug,
      listActiveMembers: async () => demo().members.filter((m) => m.status === "active").map(({ id, name }) => ({ id, name })),
      upsertResponse: async (r) => demoUpsertResponse(r),
    };
  const db = supabaseAdmin();
  return {
    getEvent: getEventBySlug,
    async listActiveMembers() {
      const { data, error } = await db.from("hm_members").select("id, name").eq("status", "active");
      if (error) throw error;
      return data;
    },
    async upsertResponse(r) {
      const row = { ...r, updated_at: new Date().toISOString() };
      if (r.member_id) {
        const { error } = await db.from("hm_responses").upsert(row, { onConflict: "event_id,member_id" });
        if (error) throw error;
        return;
      }
      // sem vínculo: índice único parcial não serve para upsert via API, então busca e atualiza
      const { data: prev, error: e1 } = await db
        .from("hm_responses")
        .select("id")
        .eq("event_id", r.event_id)
        .is("member_id", null)
        .eq("guest_name_key", r.guest_name_key!)
        .maybeSingle();
      if (e1) throw e1;
      const { error } = prev
        ? await db.from("hm_responses").update(row).eq("id", prev.id)
        : await db.from("hm_responses").insert(row);
      if (error) throw error;
    },
  };
}

export async function getActiveMember(id: string) {
  if (isDemo()) { const m = demo().members.find((x) => x.id === id && x.status === "active"); return m ? { id: m.id, name: m.name, groups: m.groups } : null; }
  const { data, error } = await supabaseAdmin().from("hm_members").select("id, name, groups").eq("id", id).eq("status", "active").maybeSingle();
  if (error && error.code !== "22P02") throw error;
  return data as { id: string; name: string; groups: string[] } | null;
}

export async function getMemberResponse(eventId: string, memberId: string) {
  if (isDemo()) { const r = demo().responses.find((x) => x.event_id === eventId && x.member_id === memberId); return r ? { answers: r.answers, total_cents: r.total_cents } : null; }
  const { data, error } = await supabaseAdmin()
    .from("hm_responses")
    .select("answers, total_cents")
    .eq("event_id", eventId)
    .eq("member_id", memberId)
    .maybeSingle();
  if (error) throw error;
  return data as { answers: Record<string, unknown>; total_cents: number } | null;
}
