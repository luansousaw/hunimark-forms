# Hunimark Forms — Design

Data: 2026-12-09 · Status: aprovado (2026-12-09)

## 1. Intenção e porquê

O Hunimark (grupo de networking) faz várias experiências (kart, churrasco, etc.). Hoje as confirmações vão por Google Forms, que não sabe quem é membro. O Luan quer:

- criar formulários de evento **conversando com o Claude Code** (evento, infos, perguntas, imagem enviada ou gerada) e receber um **link oficial bonito** para mandar nos grupos;
- cruzar respostas com a **lista oficial de membros** e ver **quem confirmou e quem falta**;
- **analytics globais** entre eventos;
- futuramente, **cobrar por WhatsApp** quem não respondeu.

## 2. Objetivos, não-objetivos, anti-objetivos

**Objetivos (MVP)**
- Base de membros sincronizada a partir dos grupos da comunidade Hunimark no WhatsApp.
- Formulário público por evento, mobile-first, com capa, infos e perguntas configuráveis.
- Identificação do membro: nome + 4 últimos dígitos do celular, com "lembrar este celular".
- Link geral (vai nos grupos) + link pessoal por membro (pula identificação).
- Painel admin: confirmados × faltam por evento, totais por opção, valor estimado, marcar pago, exportar CSV, copiar lista de quem falta.
- Criação/edição de evento feita pelo Claude Code (sem editor visual no MVP).

**Não-objetivos (agora)**
- Editor visual de formulário no painel.
- Pagamento online (PIX/cartão). O valor é "paga na hora"; só registramos total e pago/não pago.
- Envio de WhatsApp (fase 3).
- Login de membro com senha/email.

**Anti-objetivos (seria fracasso mesmo funcionando)**
- Membro desistir no meio porque o formulário é mais chato que o Google Forms.
- Lista de membros desatualizada a ponto de "quem falta" não ser confiável.
- Expor celulares dos membros publicamente.

## 3. Restrições

- Membros abrem o link pelo WhatsApp, no celular → tudo mobile-first, poucos toques.
- API oficial do WhatsApp **não lê membros de grupos**. Sync no MVP é via WhatsApp Web no Chrome do Luan (Claude in Chrome), sob demanda.
- Custo ~zero: Supabase free + Vercel free.

## 4. Abordagens consideradas

| Abordagem | Troca | Decisão |
|---|---|---|
| **App próprio Next.js + Supabase + Vercel** | Controle total de visual, identificação e painel; mais código | **Escolhida** |
| Tally/Typeform + n8n + Supabase | Menos código; identificação improvisada, visual limitado, plano pago | Descartada |
| Google Forms via API + Sheets | Familiar; não identifica membro (o problema central) | Descartada |

Sync de membros: **WhatsApp Web via Chrome (manual, sob demanda)** escolhido para o MVP; Evolution API (automático, também envia mensagens, risco de bloqueio) fica para a fase 3.

Identificação: **nome + 4 dígitos + lembrar celular** escolhida (Luan). Email sem senha descartado (atrito alto vindo do WhatsApp). Código por WhatsApp fica como upgrade quando a fase 3 existir.

## 5. Desenho

### 5.1 Stack
- Next.js (App Router, TypeScript) + Tailwind. Painel admin seguindo o template **painel-base** (skill `adaptar-template`).
- Supabase: Postgres, Storage (bucket `covers`), Auth (só para o admin).
- Deploy Vercel. Domínio próprio depois.

### 5.2 Dados

```
members
  id uuid pk
  name text                 -- nome exibido (do WhatsApp, editável)
  phone text unique         -- E.164, ex: +5512999998888
  groups text[]             -- ex: {'Terça','Quinta'} (grupos da comunidade)
  status text               -- 'active' | 'inactive'
  personal_token text unique -- para link pessoal
  last_synced_at timestamptz
  created_at timestamptz

events
  id uuid pk
  slug text unique          -- ex: kart-dez-2026
  title text
  description text          -- markdown simples (data, local, horário)
  starts_at timestamptz
  location text
  cover_url text
  status text               -- 'draft' | 'open' | 'closed'
  closes_at timestamptz null
  fields jsonb              -- ver 5.3
  created_at timestamptz

responses
  id uuid pk
  event_id uuid fk
  member_id uuid fk null    -- null = convidado
  guest_name text null
  guest_phone text null
  answers jsonb             -- { fieldId: valor }
  total_cents int           -- calculado no servidor a partir das opções
  paid boolean default false
  created_at, updated_at timestamptz
  unique (event_id, member_id)
```

RLS ligado em tudo e **nenhuma policy**: só a service role, usada no servidor Next, acessa dados. Admin faz login pelo Supabase Auth; o servidor confere o email em `ADMIN_EMAILS` antes de ler com a service role.

### 5.3 Campos do formulário (`events.fields`)

```json
[
  { "id": "participacao", "type": "single", "label": "Vai para o kart?", "required": true,
    "options": [
      { "id": "kart", "label": "Vou somente no kart", "price_cents": 15000 },
      { "id": "churras", "label": "Vou somente no churrasco", "price_cents": 4000 },
      { "id": "ambos", "label": "Kart e churrasco", "price_cents": 19000 }
    ] }
]
```
Tipos MVP: `text`, `textarea`, `single`, `multi`, `number`. Nome não é campo: vem da identificação. Uma opção pode marcar `"declines": true` ("não vou") — conta como respondeu, não como confirmado.

### 5.4 Fluxo do membro
1. Abre `/e/<slug>` (link geral). Vê capa, título, infos.
2. Se já tem cookie de identificação → nome já aparece ("Respondendo como João · não é você?").
3. Senão: busca o nome (aparece após 2 letras, só membros ativos, **só nomes**, nunca telefone) → digita 4 últimos dígitos → servidor valida → grava cookie httpOnly assinado (1 ano).
4. Link pessoal `/e/<slug>?t=<personal_token>` pula 2-3 e grava o mesmo cookie.
5. "Não estou na lista" → nome + celular → resposta como **convidado**.
6. Responde, envia, vê tela de confirmação com resumo e total. Pode voltar e **editar** enquanto o evento estiver `open`.
7. Limite: 5 tentativas erradas de dígitos por IP/membro em 15 min.

### 5.5 Painel admin (`/admin`)
- Lista de eventos: status, confirmados / ativos, % resposta.
- Página do evento: cards (confirmados, não vão, faltam, convidados, valor estimado), totais por opção, tabela de respostas (marcar pago), aba **Faltam** (membros ativos sem resposta, filtro por grupo, botão copiar lista e copiar links pessoais), exportar CSV, abrir/fechar evento.
- Membros: lista, grupos, status, link pessoal, histórico de presença.

### 5.6 Operação pelo Claude Code
- **Criar/editar evento:** Claude escreve `events/<slug>.json` no repo e roda `npm run event:upsert events/<slug>.json` (valida o JSON, sobe a capa no Storage, grava no banco, imprime o link). Capa: imagem enviada pelo Luan ou gerada pelo Claude.
- **Sincronizar membros:** Claude abre WhatsApp Web no Chrome, lê os participantes de cada grupo da comunidade, salva `sync/members-<data>.json` (`[{name, phone, group}]`) e roda `npm run members:sync <arquivo>`: upsert por telefone, junta grupos, quem não apareceu em nenhum grupo vira `inactive` (nunca apaga). Imprime resumo: novos, saíram, mudaram de grupo.
- Os dois comandos ficam documentados num `CLAUDE.md` do projeto para qualquer sessão futura saber operar.

### 5.7 Distribuição (entrega ao Álvaro)
- Luan constrói e testa com contas próprias de teste; publica repositório no GitHub.
- Operador final: **Álvaro** (líder do Hunimark, não técnico), no Claude Code dele.
- Infra no nome do Álvaro/Hunimark (Supabase + Vercel grátis) — dados dos membros ficam com o dono (LGPD). Configuração inicial feita uma vez, guiada pela skill `/configurar`.
- Repo traz skills em `.claude/skills/`: `/configurar`, `/criar-evento`, `/sincronizar-membros`, `/quem-falta`. Nada no código aponta para contas do Luan.
- Sync de membros roda no WhatsApp Web do Álvaro (Claude in Chrome dele).
- README em português para leigo.

## 6. Fases
1. **MVP** — tudo de 5.1–5.6.
2. **Analytics globais** — presença por evento, por grupo/dia, ranking de membros, receita estimada, tendência.
3. **WhatsApp** — Evolution API: cobrança de quem falta com link pessoal, sync automático, opcional código por WhatsApp na identificação.

## 7. Riscos
- **Telefone visível no WhatsApp Web:** em comunidades, o WhatsApp pode esconder o número de quem não é contato. Primeira tarefa da implementação: spike lendo 1 grupo para confirmar que nome+telefone aparecem. Se não aparecerem, plano B: exportar contatos / cadastro inicial por formulário.
- **Nomes do WhatsApp** são o que o membro escolheu ou como o Luan salvou. Nome é editável no painel; telefone é a chave.

## 8. Decisões do Claude (Luan pode corrigir)
- Vercel para hospedagem; domínio depois.
- Membro pode editar a resposta enquanto o evento estiver aberto.
- Convidado ("não estou na lista") permitido, separado do controle de presença.
- Opção "não vou" conta como resposta.
- Busca mostra só nomes de membros ativos; nunca telefones.
- Painel protegido por senha (`ADMIN_PASSWORD`, sessão assinada de 30 dias). Mudou de login por email porque o projeto Supabase (CENTRAL OPERACIONAL) é compartilhado com outros sistemas.

## 9. Deixado para quem construir
- Layout exato das telas (seguir painel-base no admin; formulário público com a identidade visual do Hunimark: azul/preto da capa).
- Nomes de componentes, organização de pastas, bibliotecas de UI menores.
