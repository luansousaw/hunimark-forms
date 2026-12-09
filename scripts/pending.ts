// Uso: npm run pending -- <slug>
// Mostra quem confirmou e quem falta (por grupo), com o link pessoal de cada um que falta.
import { createClient } from "@supabase/supabase-js";
import { eventStats } from "../src/lib/event-stats";
import type { Field } from "../src/lib/event-spec";

async function main() {
  const slug = process.argv[2];
  if (!slug) throw new Error("Informe o evento: npm run pending -- <slug>");
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });

  const { data: event, error } = await db.from("hm_events").select("id, slug, title, fields").eq("slug", slug).maybeSingle();
  if (error) throw error;
  if (!event) throw new Error(`Evento não encontrado: ${slug}`);

  const [{ data: members, error: e1 }, { data: responses, error: e2 }] = await Promise.all([
    db.from("hm_members").select("id, name, groups, personal_token").eq("status", "active").order("name"),
    db.from("hm_responses").select("member_id, guest_name, answers, total_cents, paid").eq("event_id", event.id),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;

  const s = eventStats(members, responses, event.fields as Field[]);
  const link = `${process.env.NEXT_PUBLIC_SITE_URL}/e/${event.slug}`;
  const token = new Map(members.map((m) => [m.id, m.personal_token as string]));

  console.log(`${event.title}`);
  console.log(`Confirmados: ${s.confirmed} · Não vão: ${s.declined} · Convidados: ${s.guests} · Faltam: ${s.pending.length} (${Math.round(s.responseRate * 100)}% responderam)`);
  console.log(`Previsto: R$ ${(s.expected_cents / 100).toFixed(2)} · Pago: R$ ${(s.paid_cents / 100).toFixed(2)}\n`);

  const byGroup = new Map<string, typeof s.pending>();
  for (const m of s.pending) for (const g of m.groups.length ? m.groups : ["(sem grupo)"]) byGroup.set(g, [...(byGroup.get(g) ?? []), m]);
  for (const [g, list] of [...byGroup].sort()) {
    console.log(`— ${g} (${list.length})`);
    for (const m of list) console.log(`  ${m.name}: ${link}?t=${token.get(m.id)}`);
  }
  if (!s.pending.length) console.log("Todo mundo respondeu 🎉");
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
