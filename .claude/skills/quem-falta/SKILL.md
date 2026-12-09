---
name: quem-falta
description: Mostra quem já confirmou e quem ainda falta responder um evento do Hunimark, por grupo, com o link pessoal de cada um. Use quando perguntarem "quem falta?", "quantos confirmaram?", "como está o kart?", "manda a lista de quem não respondeu".
---

# Quem falta

1. Descubra o evento. Se não estiver claro, liste os arquivos em `events/` e pergunte qual.
2. Rode:
   ```bash
   npm run pending -- <slug>
   ```
3. Apresente de forma curta: confirmados, não vão, convidados, faltam (e %), valor previsto/pago, e a lista de quem falta agrupada por dia.
4. Se o operador quiser cobrar no WhatsApp, ofereça a mensagem pronta para cada pessoa com o **link pessoal** dela (o link já identifica o membro, sem precisar digitar o nome). Envio automático pelo WhatsApp ainda não existe (fase 3): o operador copia e envia.

O painel `/admin` mostra o mesmo com filtros por grupo, botão **WhatsApp** em cada pessoa (abre a conversa com a mensagem e o link pessoal prontos; quem envia é o operador), "copiar links pessoais", exportação para Excel e **PDF** da lista de confirmados e da lista completa (com a tag "Não confirmado").
