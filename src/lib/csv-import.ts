import type { IncomingMember } from "./member-sync";

const ALIAS: Record<keyof IncomingMember, string[]> = {
  name: ["name", "nome", "membro", "nome completo"],
  phone: ["phone", "telefone", "celular", "whatsapp", "fone", "tel"],
  group: ["group", "grupo", "turma", "dia"],
};
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Lê CSV (separador , ou ;, aspas, BOM) em linhas de colunas. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const first = src.split(/\r?\n/, 1)[0] ?? "";
  const sep = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

/** Planilha → membros. Cabeçalho aceito em português ou inglês (nome, telefone/celular/whatsapp, grupo/turma). Só "nome" é obrigatório. */
export function membersFromCsv(text: string): IncomingMember[] {
  const [head, ...body] = parseCsv(text);
  if (!head) return [];
  const col = (k: keyof IncomingMember) => head.findIndex((h) => ALIAS[k].includes(norm(h)));
  const [n, p, g] = [col("name"), col("phone"), col("group")];
  if (n < 0) throw new Error('A planilha precisa de uma coluna "nome" na primeira linha.');
  return body.map((r) => ({ name: r[n] ?? "", phone: p >= 0 ? r[p] : null, group: g >= 0 ? r[g] : null }));
}
