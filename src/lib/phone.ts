/** Normaliza telefone para E.164. Números BR sem DDI recebem +55; celular BR de 8 dígitos ganha o 9. */
export function normalizePhone(raw: string): string | null {
  const hasPlus = raw.trim().startsWith("+");
  let d = raw.replace(/\D/g, "");
  if (!d) return null;

  // sem DDI: assume Brasil (DDD + 8 ou 9 dígitos)
  if (!hasPlus && (d.length === 10 || d.length === 11)) d = "55" + d;

  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) {
    const ddd = d.slice(2, 4);
    let num = d.slice(4);
    // celular antigo sem o 9 (começa com 6-9)
    if (num.length === 8 && /^[6-9]/.test(num)) num = "9" + num;
    return `+55${ddd}${num}`;
  }

  if (d.length < 10 || d.length > 15) return null;
  return `+${d}`;
}

export function last4(phone: string): string {
  return phone.replace(/\D/g, "").slice(-4);
}
