// Uso: npm run limpar-teste -- --yes
// Apaga TUDO das tabelas hm_* (membros, eventos, respostas) e as capas do bucket hm-covers.
// Serve para tirar os dados de exemplo antes de usar de verdade. Não mexe em nenhuma outra tabela.
import { createClient } from "@supabase/supabase-js";

async function main() {
  if (!process.argv.includes("--yes")) {
    console.log("Isto apaga TODOS os membros, eventos e respostas. Para confirmar, rode: npm run limpar-teste -- --yes");
    process.exit(1);
  }
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  // ordem respeita as chaves estrangeiras; "neq" com id impossível = apagar todas as linhas
  for (const table of ["hm_responses", "hm_identify_attempts", "hm_events", "hm_members"]) {
    const col = table === "hm_identify_attempts" ? "key" : "id";
    const { error } = await db.from(table).delete().neq(col, "00000000-0000-0000-0000-000000000000");
    if (error) throw new Error(`${table}: ${error.message}`);
    console.log(`${table}: limpa`);
  }
  const names = ((await db.storage.from("hm-covers").list()).data ?? []).map((f) => f.name);
  if (names.length) await db.storage.from("hm-covers").remove(names);
  console.log(`capas removidas: ${names.length}`);
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
