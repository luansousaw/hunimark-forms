// Uso: npm run members:sync -- <arquivo.json | arquivo.csv | https://link-da-planilha-csv> [--dry-run] [--force] [--sem-desativar]
//   JSON: [{ "name": "...", "phone": "...", "group": "Terça" }]   (só name é obrigatório)
//   CSV:  primeira linha com nome, telefone/celular/whatsapp, grupo/turma  (Google Sheets: Arquivo → Compartilhar → Publicar na Web → CSV)
//   --sem-desativar  só adiciona/atualiza; ninguém vira inativo (use para listas parciais)
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { membersFromCsv } from "../src/lib/csv-import";
import { planSync, type ExistingMember, type IncomingMember } from "../src/lib/member-sync";

const MAX_DEACTIVATE_RATIO = 0.3;

async function load(src: string): Promise<IncomingMember[]> {
  const isUrl = /^https?:\/\//i.test(src);
  let text: string;
  if (isUrl) {
    const r = await fetch(src);
    if (!r.ok) throw new Error(`Não consegui baixar a planilha (${r.status}). Ela está publicada como CSV?`);
    text = await r.text();
  } else text = readFileSync(src, "utf8");
  const looksJson = /^\s*[[{]/.test(text);
  if (looksJson) {
    const data = JSON.parse(text);
    if (!Array.isArray(data)) throw new Error("JSON inválido: esperado uma lista [{ name, phone, group }]");
    return data;
  }
  return membersFromCsv(text);
}

async function main() {
  const args = process.argv.slice(2);
  const src = args.find((a) => !a.startsWith("--"));
  const dryRun = args.includes("--dry-run");
  const force = args.includes("--force");
  const onlyAdd = args.includes("--sem-desativar");
  if (!src) throw new Error("Informe a fonte: npm run members:sync -- membros.csv (ou .json, ou link CSV)");

  const incoming = await load(src);
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const { data: existing, error } = await db.from("hm_members").select("id, phone, name, groups, status");
  if (error) throw error;

  const plan = planSync(existing as ExistingMember[], incoming, { deactivateMissing: !onlyAdd });
  const { added, left, regrouped, invalid, noPhone } = plan.report;
  console.log(`Lidos: ${incoming.length} linhas → ${plan.upserts.length} membros únicos`);
  console.log(`Novos/voltaram (${added.length}): ${added.join(", ") || "-"}`);
  console.log(`Saíram (${left.length}): ${left.join(", ") || "-"}`);
  console.log(`Mudaram de grupo (${regrouped.length}): ${regrouped.join(", ") || "-"}`);
  console.log(`Sem telefone (${noPhone.length}): ${noPhone.length ? "ok para responder o formulário, mas sem botão de WhatsApp" : "-"}`);
  if (invalid.length) console.log(`Telefones inválidos, cadastrados sem telefone (${invalid.length}): ${invalid.join(", ")}`);

  if (plan.deactivateRatio > MAX_DEACTIVATE_RATIO && !force) {
    console.error(
      `\nABORTADO: ${Math.round(plan.deactivateRatio * 100)}% dos membros ativos seriam desativados. ` +
        "Provavelmente a lista está incompleta. Confira, use --sem-desativar (só adicionar) ou --force.",
    );
    process.exit(1);
  }
  if (dryRun) return console.log("\n(dry-run: nada foi gravado)");

  const now = new Date().toISOString();
  for (const u of plan.upserts) {
    const row = { phone: u.phone, name: u.name, groups: u.groups, status: u.status, last_synced_at: now };
    const { error: e } = u.id
      ? await db.from("hm_members").update(row).eq("id", u.id)
      : u.phone
        ? await db.from("hm_members").upsert(row, { onConflict: "phone" })
        : await db.from("hm_members").insert(row);
    if (e) throw new Error(`${u.name}: ${e.message}`);
  }
  if (plan.deactivate.length) {
    const { error: e } = await db.from("hm_members").update({ status: "inactive" }).in("id", plan.deactivate);
    if (e) throw e;
  }
  console.log("\nSincronização gravada.");
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
