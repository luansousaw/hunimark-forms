// Uso: npm run event:upsert -- events/<slug>.json
// Cria ou atualiza o evento (por slug), sobe a capa e imprime o link geral.
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { EventSpecSchema, removedOptionIds, type Field } from "../src/lib/event-spec";
import { capFirst, capSentences } from "../src/lib/text";

const MIME: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Informe o arquivo: npm run event:upsert -- events/<slug>.json");

  const parsed = EventSpecSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.success) {
    console.error("Arquivo do evento inválido:");
    for (const i of parsed.error.issues) console.error(`  - ${i.path.join(".") || "(raiz)"}: ${i.message}`);
    process.exit(1);
  }
  const raw = parsed.data;
  // Escrita padronizada: maiúscula no início de títulos, rótulos e frases
  const spec = {
    ...raw,
    title: capFirst(raw.title),
    subtitle: capFirst(raw.subtitle),
    location: capFirst(raw.location),
    price_label: capFirst(raw.price_label),
    description: capSentences(raw.description),
    fields: raw.fields.map((f) => ({
      ...f,
      label: capFirst(f.label),
      options: f.options?.map((o) => ({ ...o, label: capFirst(o.label) })),
    })),
  };

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });

  const { data: prev, error: prevErr } = await db.from("hm_events").select("id, fields, cover_url").eq("slug", spec.slug).maybeSingle();
  if (prevErr) throw prevErr;

  // não deixa remover opção que já foi escolhida por alguém
  if (prev) {
    const removed = removedOptionIds(prev.fields as Field[], spec.fields);
    if (removed.length) {
      const { data: resp, error } = await db.from("hm_responses").select("answers").eq("event_id", prev.id);
      if (error) throw error;
      const used = removed.filter((k) => {
        const [fid, oid] = k.split(":");
        return resp.some((r) => {
          const v = (r.answers as Record<string, unknown>)[fid];
          return v === oid || (Array.isArray(v) && v.includes(oid));
        });
      });
      if (used.length) {
        console.error(`Não dá para remover/renomear opções que já têm resposta: ${used.join(", ")}. Mantenha o id da opção (pode mudar o texto).`);
        process.exit(1);
      }
    }
  }

  let cover_url: string | null = prev?.cover_url ?? null;
  if (spec.cover) {
    const coverPath = path.resolve(path.dirname(file), spec.cover);
    if (!existsSync(coverPath)) throw new Error(`Capa não encontrada: ${coverPath}`);
    const ext = path.extname(coverPath).toLowerCase();
    if (!MIME[ext]) throw new Error(`Formato de capa não suportado: ${ext} (use png, jpg ou webp)`);
    const key = `${spec.slug}${ext}`;
    const { error } = await db.storage.from("hm-covers").upload(key, readFileSync(coverPath), { upsert: true, contentType: MIME[ext] });
    if (error) throw error;
    // ?v= força o WhatsApp/navegador a pegar a capa nova
    cover_url = `${db.storage.from("hm-covers").getPublicUrl(key).data.publicUrl}?v=${Date.now()}`;
  }

  const row = {
    slug: spec.slug,
    title: spec.title,
    subtitle: spec.subtitle,
    price_label: spec.price_label,
    description: spec.description,
    starts_at: spec.starts_at,
    location: spec.location,
    status: spec.status,
    closes_at: spec.closes_at ?? null,
    fields: spec.fields,
    cover_url,
  };
  const { error } = await db.from("hm_events").upsert(row, { onConflict: "slug" });
  if (error) throw error;

  console.log(`${prev ? "Evento atualizado" : "Evento criado"}: ${spec.title} (${spec.status})`);
  console.log(`Link geral: ${process.env.NEXT_PUBLIC_SITE_URL}/e/${spec.slug}`);
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
