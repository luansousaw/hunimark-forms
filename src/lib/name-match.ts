/** Normaliza para comparar: sem acento, minúsculo, só letras/números e espaços simples. */
export function nameKey(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const tokens = (s: string) => nameKey(s).split(" ").filter(Boolean);

// edição de no máximo 1 letra (troca, falta ou sobra)
function within1(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}
// erro de digitação só é tolerado em palavras longas (evita confundir "Ana" com "Ani")
const sameToken = (a: string, b: string) => a === b || (a.length >= 5 && b.length >= 5 && within1(a, b));

export type MatchResult<T> = { kind: "match"; member: T } | { kind: "ambiguous"; candidates: T[] } | { kind: "none" };

/**
 * Procura o membro pelo nome digitado. Do mais exato ao mais flexível:
 * 1) nome igual; 2) primeiro e último nome iguais; 3) todas as palavras digitadas aparecem no nome do membro (ou vice-versa).
 * Só considera encontrado se houver exatamente um candidato no nível; senão é ambíguo (o organizador vincula no painel).
 */
export function matchMember<T extends { name: string }>(input: string, members: T[]): MatchResult<T> {
  const q = tokens(input);
  if (q.length === 0) return { kind: "none" };
  const key = q.join(" ");
  const tiers: ((m: string[]) => boolean)[] = [
    (m) => m.join(" ") === key,
    (m) => q.length >= 2 && m.length >= 2 && sameToken(q[0], m[0]) && sameToken(q[q.length - 1], m[m.length - 1]),
    (m) => q.length >= 2 && (q.every((t) => m.some((x) => sameToken(t, x))) || m.every((x) => q.some((t) => sameToken(t, x)))),
  ];
  for (const test of tiers) {
    const found = members.filter((mem) => test(tokens(mem.name)));
    if (found.length === 1) return { kind: "match", member: found[0] };
    if (found.length > 1) return { kind: "ambiguous", candidates: found };
  }
  return { kind: "none" };
}
