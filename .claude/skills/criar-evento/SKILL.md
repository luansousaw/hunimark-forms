---
name: criar-evento
description: Cria ou edita um formulário de evento do Hunimark (kart, churrasco, mastermind…) e devolve o link para mandar nos grupos. Use quando pedirem "cria o evento", "novo formulário", "abre confirmação para…", "muda o evento X", "fecha/reabre as respostas".
---

# Criar ou editar evento

Fale em português simples. O operador normalmente não é técnico.

## 1. Entender o evento
Do que a pessoa disse, monte: título, data e hora (fuso de Brasília), local, descrição curta, perguntas e valores. Pergunte **só** o que faltar, numa mensagem só. Valores em reais viram centavos (`R$ 150` → `15000`).

Regra de ouro para perguntas de presença: sempre incluir uma opção de "não vou" com `"declines": true` (assim quem não vai conta como respondeu).

## 2. Mostrar o resumo e pedir OK
Mostre em lista: título, data/hora, local, perguntas com opções e valores, prazo (se houver). Só siga depois do "ok".

## 3. Escrever o arquivo
`events/<slug>.json` — slug curto, minúsculas e hífens (ex.: `kart-dez-2026`). Formato (validado por `src/lib/event-spec.ts`):

```json
{
  "slug": "kart-dez-2026",
  "title": "Kart | Última etapa do ano",
  "subtitle": "Kart + Churrasco",
  "price_label": "Kart R$ 150 · Churrasco R$ 40",
  "description": "Texto curto. Pode ter quebras de linha.",
  "starts_at": "2026-12-12T17:00:00-03:00",
  "location": "Kart Park São José dos Pinhais",
  "cover": "covers/kart-dez-2026.png",
  "status": "open",
  "closes_at": "2026-12-11T23:59:00-03:00",
  "fields": [
    { "id": "participacao", "type": "single", "label": "Vai?", "required": true,
      "options": [
        { "id": "kart", "label": "Vou no kart", "price_cents": 15000 },
        { "id": "nao", "label": "Não vou dessa vez", "declines": true }
      ] }
  ]
}
```
- Tipos de campo: `single` (escolhe 1), `multi` (marca vários; preços somam), `text`, `textarea`, `number`.
- `id` de campo/opção: minúsculas, números e `_`. **Ao editar, nunca mude o `id` de uma opção que já tem resposta** (o script recusa); pode mudar o texto.
- `subtitle` (linha abaixo do título) e `price_label` (texto do valor no cartão; se vazio, é calculado das opções) são opcionais. O cartão do topo é quadrado: foto da capa limpa em cima, degradê até o preto e, embaixo, título, subtítulo, data, local e valor. A descrição aparece logo abaixo do cartão. No computador o cartão fica horizontal: foto à direita e degradê vindo da esquerda. Por isso a capa deve ter o assunto na metade de cima e mais para a direita.
- **Escrita profissional:** títulos, subtítulos, locais e opções começam com maiúscula e frases terminam com pontuação; o script já corrige a maiúscula inicial, mas escreva certo.
- `cover` é opcional: imagem em `events/covers/` (png/jpg/webp, horizontal, ideal 1600×900; o cartão escurece a parte de baixo para o texto aparecer). Se a pessoa mandar imagem, salve lá. Se pedir para gerar, gere uma capa no estilo Hunimark (fundo escuro, azul `#4586f7`, título do evento) e salve lá.
- `closes_at` é opcional (depois disso o formulário fecha sozinho).
- `status`: `open` publica; `draft` guarda sem publicar; `closed` encerra.

## 4. Publicar
```bash
npm run event:upsert -- events/<slug>.json
```
Se der erro de validação, corrija o JSON e rode de novo.

## 5. Entregar
Devolva o **link geral** impresso pelo script e um texto pronto para colar no grupo, por exemplo:

> 🏁 *Kart | última etapa do ano* — sábado 12/12, 17h, Kart Park SJP.
> Confirme sua presença até sexta: <link>

Fechar/reabrir respostas: mude `status` no JSON e rode o passo 4 (ou use o botão no painel `/admin`).
