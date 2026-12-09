// Uso: npm run members:sync -- sync/members-AAAA-MM-DD.json [--dry-run] [--force]
// Arquivo: [{ "name": "...", "phone": "...", "group": "Terça" }]
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { planSync, type ExistingMember, type IncomingMember } from "../src/lib/member-sync";

const MAX_DEACTIVATE_RATIO = 0.3;

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  const dryRun = args.includes("--dry-run");
  const force = args.includes("--force");
  if (!file) throw new Error("Informe o arquivo: npm run members:sync -- sync/members-AAAA-MM-DD.json");

  const incoming = JSON.parse(readFileSync(file, "utf8")) as IncomingMember[];
  if (!Array.isArray(incoming) || incoming.some((r) => !r.name || !r.phone || !r.group))
    throw new Error("Arquivo inválido: esperado [{ name, phone, group }]");

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
  const { data: existing, error } = await db.from("hm_members").select("id, phone, name, groups, status");
  if (error) throw error;

  const plan = planSync(existing as ExistingMember[], incoming);
  const { added, left, regrouped, invalid } = plan.report;
  console.log(`Lidos: ${incoming.length} linhas → ${plan.upserts.length} membros únicos`);
  console.log(`Novos/voltaram (${added.length}): ${added.join(", ") || "-"}`);
  console.log(`Saíram (${left.length}): ${left.join(", ") || "-"}`);
  console.log(`Mudaram de grupo (${regrouped.length}): ${regrouped.join(", ") || "-"}`);
  if (invalid.length) console.log(`Telefones inválidos (${invalid.length}): ${invalid.join(", ")}`);

  if (plan.deactivateRatio > MAX_DEACTIVATE_RATIO && !force) {
    console.error(
      `\nABORTADO: ${Math.round(plan.deactivateRatio * 100)}% dos membros ativos seriam desativados. ` +
        "Provavelmente algum grupo não foi lido. Confira o arquivo ou rode com --force.",
    );
    process.exit(1);
  }
  if (dryRun) return console.log("\n(dry-run: nada foi gravado)");

  const now = new Date().toISOString();
  if (plan.upserts.length) {
    const { error: e } = await db
      .from("hm_members")
      .upsert(plan.upserts.map((u) => ({ ...u, last_synced_at: now })), { onConflict: "phone" });
    if (e) throw e;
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
