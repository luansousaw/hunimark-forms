"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkAdminPassword } from "@/lib/admin-auth";
import { endAdminSession, requireAdmin, startAdminSession } from "@/lib/admin-session";
import { identifyStore } from "@/lib/stores";
import { MAX_WRONG, WINDOW_MS } from "@/lib/identify";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function login(_: string | null, form: FormData): Promise<string | null> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const store = identifyStore();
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
  const { error } = await supabaseAdmin().from("hm_responses").update({ paid }).eq("id", responseId);
  if (error) throw error;
  revalidatePath(`/admin/e/${slug}`);
}

export async function setEventStatus(slug: string, status: "open" | "closed") {
  await requireAdmin();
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
  const { error } = await supabaseAdmin().from("hm_members").update({ name }).eq("id", id);
  if (error) throw error;
  revalidatePath("/admin/membros");
}
