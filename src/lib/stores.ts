import "server-only";
import { supabaseAdmin } from "./supabase/server";
import type { IdentifyStore } from "./identify";
import type { RespondStore, StoredEvent } from "./respond";

export function identifyStore(): IdentifyStore {
  const db = supabaseAdmin();
  return {
    async getMember(id) {
      const { data, error } = await db.from("hm_members").select("id, phone, status").eq("id", id).maybeSingle();
      if (error && error.code !== "22P02") throw error; // 22P02 = uuid inválido → não encontrado
      return data;
    },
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

export async function getEventBySlug(slug: string) {
  const { data, error } = await supabaseAdmin().from("hm_events").select("*").eq("slug", slug).maybeSingle();
  if (error) throw error;
  return data as (StoredEvent & { title: string; description: string; starts_at: string; location: string; cover_url: string | null; subtitle: string; price_label: string }) | null;
}

export async function getMemberByToken(token: string) {
  const { data, error } = await supabaseAdmin()
    .from("hm_members")
    .select("id")
    .eq("personal_token", token)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function respondStore(): RespondStore {
  const db = supabaseAdmin();
  return {
    getEvent: getEventBySlug,
    async findActiveMemberIdByPhone(phone) {
      const { data, error } = await db.from("hm_members").select("id").eq("phone", phone).eq("status", "active").maybeSingle();
      if (error) throw error;
      return data?.id ?? null;
    },
    async upsertResponse(r) {
      const row = { ...r, updated_at: new Date().toISOString() };
      if (r.member_id) {
        const { error } = await db.from("hm_responses").upsert(row, { onConflict: "event_id,member_id" });
        if (error) throw error;
        return;
      }
      // convidado: índice único parcial não serve para upsert via API, então busca e atualiza
      const { data: prev, error: e1 } = await db
        .from("hm_responses")
        .select("id")
        .eq("event_id", r.event_id)
        .is("member_id", null)
        .eq("guest_phone", r.guest_phone!)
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
  const { data, error } = await supabaseAdmin().from("hm_members").select("id, name, groups").eq("id", id).eq("status", "active").maybeSingle();
  if (error && error.code !== "22P02") throw error;
  return data as { id: string; name: string; groups: string[] } | null;
}

export async function getMemberResponse(eventId: string, memberId: string) {
  const { data, error } = await supabaseAdmin()
    .from("hm_responses")
    .select("answers, total_cents")
    .eq("event_id", eventId)
    .eq("member_id", memberId)
    .maybeSingle();
  if (error) throw error;
  return data as { answers: Record<string, unknown>; total_cents: number } | null;
}
