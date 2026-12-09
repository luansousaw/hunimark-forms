/** Link que abre o WhatsApp já na conversa do número, com a mensagem pronta (quem envia é a pessoa, não o sistema). */
export function whatsappLink(phoneE164: string, text: string): string {
  return `https://wa.me/${phoneE164.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

const when = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })
    .format(new Date(iso))
    .replace(/ às? /, " às ");

import { capFirst } from "./text";

export function reminderMessage(e: { name: string; title: string; startsAt: string; location: string; link: string }): string {
  const first = e.name.trim().split(/\s+/)[0];
  const place = e.location.trim() ? [`Local: ${e.location.trim()}`] : [];
  return [
    `Olá, ${first}! Tudo bem?`,
    "",
    `Estamos organizando o evento *${e.title}*.`,
    `Data: ${capFirst(when(e.startsAt))}`,
    ...place,
    "",
    "Você consegue comparecer? Confirme sua resposta rapidinho por este link:",
    e.link,
  ].join("\n");
}
