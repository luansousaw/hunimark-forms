"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkAdminPassword } from "@/lib/admin-auth";
import { endAdminSession, requireAdmin, startAdminSession } from "@/lib/admin-session";
import { attemptStore } from "@/lib/stores";
import { MAX_WRONG, WINDOW_MS } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/phone";
import { demo, isDemo } from "@/lib/demo";

export async function login(_: string | null, form: FormData): Promise<string | null> {
  if (isDemo()) redirect("/admin");
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const store = attemptStore();
  const key = `admin:${ip}`;
  if ((await store.countAttempts(key, new Date(Date.now() - WINDOW_MS))) >= MAX_WRONG)
    return "Muitas tentativas. Aguarde 15 minutos.";
  if (!checkAdminPassword(String(form.get("password") ?? ""))) {
    await store.recordAttempt([key]);
    return "Senha incorreta.";
  }
  await startAdminSession();
  redirect("/admin");
}

export async function logout() {
  await endAdminSession();
  redirect("/admin/login");
}

export async function setPaid(responseId: string, paid: boolean, slug: string) {
  await requireAdmin();
  if (isDemo()) {
    const r = demo().responses.find((x) => x.id === responseId);
    if (r) r.paid = paid;
    return revalidatePath(`/admin/e/${slug}`);
  }
  const { error } = await supabaseAdmin().from("hm_responses").update({ paid }).eq("id", responseId);
  if (error) throw error;
  revalidatePath(`/admin/e/${slug}`);
}

export async function setEventStatus(slug: string, status: "open" | "closed") {
  await requireAdmin();
  if (isDemo()) {
    const e = demo().events.find((x) => x.slug === slug);
    if (e) e.status = status;
    revalidatePath(`/admin/e/${slug}`);
    return revalidatePath("/admin");
  }
  const { error } = await supabaseAdmin().from("hm_events").update({ status }).eq("slug", slug);
  if (error) throw error;
  revalidatePath(`/admin/e/${slug}`);
  revalidatePath("/admin");
}

export async function renameMember(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  if (!id || !name) return;
  if (isDemo()) {
    const m = demo().members.find((x) => x.id === id);
    if (m) m.name = name;
    return revalidatePath("/admin/membros");
  }
  const { error } = await supabaseAdmin().from("hm_members").update({ name }).eq("id", id);
  if (error) throw error;
  revalidatePath("/admin/membros");
}

/** Vincula uma resposta "sem correspondência" a um membro. Se o membro já respondeu, mantém a mais recente e remove a outra. */
export async function linkResponse(form: FormData) {
  await requireAdmin();
  const responseId = String(form.get("response") ?? "");
  const memberId = String(form.get("member") ?? "");
  const slug = String(form.get("slug") ?? "");
  if (!responseId || !memberId) return;
  if (isDemo()) {
    const d = demo();
    const resp = d.responses.find((x) => x.id === responseId);
    if (!resp) return;
    const prev = d.responses.find((x) => x.event_id === resp.event_id && x.member_id === memberId);
    if (prev) d.responses.splice(d.responses.indexOf(resp.updated_at >= prev.updated_at ? prev : resp), 1);
    if (d.responses.includes(resp)) Object.assign(resp, { member_id: memberId, guest_name: null, guest_name_key: null });
    return revalidatePath(`/admin/e/${slug}`);
  }
  const db = supabaseAdmin();
  const { data: resp, error: e0 } = await db.from("hm_responses").select("event_id, updated_at").eq("id", responseId).maybeSingle();
  if (e0) throw e0;
  if (!resp) return;
  const { data: prev, error: e1 } = await db.from("hm_responses").select("id, updated_at").eq("event_id", resp.event_id).eq("member_id", memberId).maybeSingle();
  if (e1) throw e1;
  if (prev) {
    // já existe resposta desse membro: fica a mais recente
    const keepNew = resp.updated_at >= prev.updated_at;
    const drop = keepNew ? prev.id : responseId;
    const { error } = await db.from("hm_responses").delete().eq("id", drop);
    if (error) throw error;
    if (!keepNew) { revalidatePath(`/admin/e/${slug}`); return; }
  }
  const { error } = await db.from("hm_responses").update({ member_id: memberId, guest_name: null, guest_name_key: null }).eq("id", responseId);
  if (error) throw error;
  revalidatePath(`/admin/e/${slug}`);
}

export async function addMember(form: FormData) {
  await requireAdmin();
  const name = String(form.get("name") ?? "").trim().replace(/\s+/g, " ").slice(0, 120);
  const rawPhone = String(form.get("phone") ?? "").trim();
  const group = String(form.get("group") ?? "").trim().slice(0, 60);
  if (!name) return;
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  if (isDemo()) {
    demo().members.push({ id: `m-${Math.random().toString(36).slice(2, 10)}`, name, phone, groups: group ? [group] : [], status: "active", personal_token: Math.random().toString(16).slice(2).padEnd(24, "0").slice(0, 24), last_synced_at: null });
    return revalidatePath("/admin/membros");
  }
  const { error } = await supabaseAdmin().from("hm_members").insert({ name, phone, groups: group ? [group] : [], status: "active" });
  if (error) throw error;
  revalidatePath("/admin/membros");
}
