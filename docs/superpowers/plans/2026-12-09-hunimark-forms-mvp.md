# Hunimark Forms MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Plataforma de formulários de evento do Hunimark com identificação de membro, painel "confirmados × faltam" e operação via Claude Code (criar evento, sincronizar membros).

**Architecture:** Next.js App Router serve o formulário público (`/e/[slug]`) e o painel (`/admin`). Todo acesso ao banco passa por código de servidor com a service role do Supabase; o navegador nunca fala direto com tabelas. Lógica de regra (telefone, validação de respostas, sync, estatísticas, cookie) fica em funções puras em `src/lib/`, testadas com Vitest; scripts CLI em `scripts/` reutilizam essas funções.

**Tech Stack:** Next.js 15 (TypeScript, App Router), Tailwind, Supabase (Postgres, Storage, Auth), zod, Vitest, tsx (scripts), Vercel.

**Spec:** `docs/superpowers/specs/2026-12-09-hunimark-forms-design.md`

## Global Constraints

- Telefone é a chave do membro, sempre em E.164 (`+55DDDNÚMERO`).
- Site público nunca devolve telefone de membro; busca devolve só `{id, name, groups}` de membros `active`, com consulta de pelo menos 2 caracteres.
- RLS ligado em todas as tabelas, sem policies para `anon`. Nenhuma policy: só service role (servidor) acessa. Admin é checado no servidor por `ADMIN_EMAILS`.
- `total_cents` é sempre calculado no servidor a partir de `events.fields`; valor vindo do cliente é ignorado.
- Sync nunca apaga membro: quem some dos grupos vira `inactive`.
- Cookie de identificação: httpOnly, `secure`, `sameSite=lax`, assinado com HMAC (`MEMBER_COOKIE_SECRET`), validade 365 dias.
- Rate limit de identificação: 5 tentativas erradas por membro ou por IP em 15 min.
- Textos da interface em português do Brasil. Mobile-first.
- Operador final é o Álvaro (não técnico) no Claude Code dele: nada fixo em contas/emails/URLs do Luan; toda operação diária tem skill em `.claude/skills/`.
- Segredos só em `.env.local` / variáveis da Vercel; `.env*` no `.gitignore`.

## Review Focus

1. **Formatos de telefone do WhatsApp** (`+55 12 99999-8888`, `(12) 9999-8888` sem o 9, número estrangeiro) → normalizados para um único E.164; os 4 dígitos comparam com os 4 finais. Teste em Task 2.
2. **Homônimos** (dois "João") → busca mostra os grupos ao lado do nome; os 4 dígitos decidem. Teste em Task 5.
3. **Responder de novo / editar** → atualiza a mesma resposta (sem duplicar); evento `closed` recusa. Teste em Task 5.
4. **Resposta adulterada** (id de opção inexistente, campo obrigatório vazio, preço enviado pelo cliente) → rejeitada ou recalculada. Teste em Task 2.
5. **Leitura parcial dos grupos no sync** (um grupo não carregou) → desativação em massa. O sync aborta se mais de 30% dos ativos fossem desativados, a menos que tenha `--force`. Teste em Task 3.

---

### Task 0: Spike — telefones visíveis no WhatsApp Web (portão)

Sem código de produto. Decide se o sync via WhatsApp Web funciona.

- [ ] **Step 1:** Com Claude in Chrome, abrir WhatsApp Web → comunidade Hunimark → um grupo → "Dados do grupo" → lista de participantes.
- [ ] **Step 2:** Anotar, para 10 participantes, se aparece nome e telefone (contatos salvos mostram nome; não salvos mostram número e "~nome").
- [ ] **Step 3:** Registrar o resultado em `docs/superpowers/specs/2026-12-09-whatsapp-spike.md` (o que aparece, como extrair, quantos grupos). Se telefones não aparecem: **parar e levar ao Luan** (plano B do spec §7).
- [ ] **Step 4:** Commit `docs: resultado do spike de leitura dos grupos`.

### Task 1: Projeto base + schema do banco

**Files:**
- Create: projeto Next.js na raiz (`create-next-app` com TS, Tailwind, App Router, `src/`), `vitest.config.ts`, `.env.example`, `supabase/migrations/0001_init.sql`, `src/lib/supabase/server.ts`

**Interfaces:**
- Produces: `supabaseAdmin(): SupabaseClient` (service role, só servidor, `import 'server-only'`); tabelas `members`, `events`, `responses`, `identify_attempts`.

- [ ] **Step 1:** Scaffold Next.js, instalar `@supabase/supabase-js @supabase/ssr zod server-only` e dev `vitest tsx`. Script `"test": "vitest run"`.
- [ ] **Step 2:** Criar projeto Supabase novo `hunimark-forms` (região São Paulo) via MCP Supabase; preencher `.env.local` com `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `MEMBER_COOKIE_SECRET` (32 bytes aleatórios), `NEXT_PUBLIC_SITE_URL`, `ADMIN_EMAILS` (lista separada por vírgula). `.env.example` com as mesmas chaves vazias.
- [ ] **Step 3:** Escrever `0001_init.sql` exatamente com as tabelas do spec §5.2, mais:
  - `members.status` check `in ('active','inactive')`, `events.status` check `in ('draft','open','closed')`.
  - `personal_token` default `encode(gen_random_bytes(12),'hex')`.
  - `responses`: unique `(event_id, member_id)`; índice em `event_id`.
  - `identify_attempts(id bigserial, key text, at timestamptz default now())`, índice `(key, at)`.
  - `alter table ... enable row level security` em todas, sem policies.
  - Bucket Storage `covers` público para leitura.
- [ ] **Step 4:** Aplicar a migration (MCP `apply_migration`); rodar `get_advisors` (security) e esperar zero alertas de RLS.
- [ ] **Step 5:** `npm run build` passa. Commit `feat: projeto base e schema`.

### Task 2: Regras puras — telefone, spec de evento, validação de respostas

**Files:**
- Create: `src/lib/phone.ts`, `src/lib/event-spec.ts`, `src/lib/answers.ts`
- Test: `src/lib/phone.test.ts`, `src/lib/event-spec.test.ts`, `src/lib/answers.test.ts`

**Interfaces:**
- Produces:
  - `normalizePhone(raw: string): string | null` — E.164; números BR sem DDI recebem `+55`; celular BR de 8 dígitos ganha o 9; inválido → `null`.
  - `last4(phone: string): string`
  - `FieldSchema`, `EventSpecSchema` (zod) e tipos `Field`, `EventSpec` = `{ slug, title, description, starts_at, location, cover?: string /* caminho local */, status, closes_at?, fields: Field[] }`. `Field` = `{ id, type: 'text'|'textarea'|'single'|'multi'|'number', label, required, options?: {id,label,price_cents?,declines?}[] }`.
  - `validateAnswers(fields: Field[], answers: Record<string, unknown>): { ok: true; answers: Record<string, unknown>; total_cents: number; declined: boolean } | { ok: false; errors: Record<string, string> }`

- [ ] **Step 1: Testes que falham**
```ts
expect(normalizePhone('+55 12 99999-8888')).toBe('+5512999998888')
expect(normalizePhone('(12) 9999-8888')).toBe('+5512999998888')   // ganha o 9
expect(normalizePhone('+1 415 555 0100')).toBe('+14155550100')
expect(normalizePhone('abc')).toBeNull()
expect(last4('+5512999998888')).toBe('8888')

// fields = pergunta "participacao" do spec §5.3 (kart 15000, churras 4000, ambos 19000) + opção {id:'nao', declines:true}
expect(validateAnswers(fields, { participacao: 'ambos' })).toEqual({ ok: true, answers: { participacao: 'ambos' }, total_cents: 19000, declined: false })
expect(validateAnswers(fields, { participacao: 'nao' })).toMatchObject({ ok: true, total_cents: 0, declined: true })
expect(validateAnswers(fields, {})).toMatchObject({ ok: false, errors: { participacao: expect.any(String) } })
expect(validateAnswers(fields, { participacao: 'xyz' }).ok).toBe(false)
expect(validateAnswers(fields, { participacao: 'kart', total_cents: 1 })).toMatchObject({ ok: true, total_cents: 15000 }) // chave extra descartada
expect(EventSpecSchema.safeParse({ ...validSpec, fields: [{ id: 'a', type: 'single', label: 'x', required: true }] }).success).toBe(false) // single sem options
```
- [ ] **Step 2:** `npm test` → FAIL (módulos não existem).
- [ ] **Step 3:** Implementar os três módulos. `multi` soma preços das opções marcadas; `number` aceita só número finito; texto é aparado e limitado a 1000 caracteres.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: regras de telefone e validação de respostas`.

### Task 3: Sync de membros (`npm run members:sync`)

**Files:**
- Create: `src/lib/member-sync.ts`, `scripts/members-sync.ts`
- Test: `src/lib/member-sync.test.ts`

**Interfaces:**
- Consumes: `normalizePhone`.
- Produces: `planSync(existing: {id,phone,name,groups,status}[], incoming: {name,phone,group}[]): { upserts: {phone,name,groups,status:'active'}[]; deactivate: string[] /* ids */; report: { added: string[]; left: string[]; regrouped: string[]; invalid: string[] }; deactivateRatio: number }`
- Formato do arquivo: `sync/members-YYYY-MM-DD.json` = `[{ "name": "...", "phone": "...", "group": "Terça" }]` (pasta `sync/` no `.gitignore` — contém telefones).

- [ ] **Step 1: Testes que falham**
```ts
// mesmo telefone em 2 grupos → 1 membro com groups ['Terça','Quinta']
// membro existente ausente do arquivo → em deactivate e report.left
// telefone inválido → report.invalid, não entra em upserts
// membro inactive que reaparece → upsert com status 'active' e em report.added
// nome existente NÃO é sobrescrito pelo nome do WhatsApp (nome editado no painel prevalece); membro novo usa o nome do arquivo
// 10 ativos, arquivo só com 6 → deactivateRatio === 0.4
```
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar `planSync`. CLI `scripts/members-sync.ts <arquivo> [--force] [--dry-run]`: lê arquivo, busca membros, roda `planSync`, aborta com mensagem se `deactivateRatio > 0.3` sem `--force`, aplica upsert (`onConflict: 'phone'`) e update de status, imprime o report. Script `"members:sync": "tsx --env-file=.env.local scripts/members-sync.ts"`.
- [ ] **Step 4:** `npm test` → PASS; `npm run members:sync sync/exemplo.json --dry-run` com um arquivo de 3 membros falsos imprime o report.
- [ ] **Step 5:** Commit `feat: sincronização de membros`.

### Task 4: Criar/editar evento (`npm run event:upsert`)

**Files:**
- Create: `scripts/event-upsert.ts`, `events/exemplo-kart.json`

**Interfaces:**
- Consumes: `EventSpecSchema`, `supabaseAdmin` (o script cria seu próprio client com a service role; não importa `server-only`).
- Produces: comando `npm run event:upsert events/<slug>.json` → imprime `Link geral: ${NEXT_PUBLIC_SITE_URL}/e/<slug>`.

- [ ] **Step 1:** `events/exemplo-kart.json` reproduzindo o formulário do kart (12/12/2026 17h, Kart Park São José dos Pinhais, opções e preços do spec §5.3 + "Não vou").
- [ ] **Step 2:** Implementar: valida com `EventSpecSchema` (erros zod legíveis e exit 1), se `cover` for caminho local sobe para `covers/<slug>.<ext>` (upsert) e grava a URL pública, upsert em `events` por `slug`. Recusa mudar/remover `id` de opção que já tem resposta (evita respostas órfãs) — imprime quais.
- [ ] **Step 3:** Rodar com o exemplo → link impresso; rodar de novo → atualiza sem duplicar (conferir `select count(*) from events` = 1).
- [ ] **Step 4:** Commit `feat: criação de eventos por arquivo`.

### Task 5: Identificação e resposta (API)

**Files:**
- Create: `src/lib/member-cookie.ts`, `src/lib/identify.ts`, `src/lib/respond.ts`, `src/app/api/members/search/route.ts`, `src/app/api/identify/route.ts`, `src/app/api/e/[slug]/respond/route.ts`
- Test: `src/lib/member-cookie.test.ts`, `src/lib/identify.test.ts`, `src/lib/respond.test.ts`

**Interfaces:**
- Consumes: `supabaseAdmin`, `last4`, `normalizePhone`, `validateAnswers`.
- Produces:
  - `signMemberId(id: string): string`, `verifyMemberCookie(value: string | undefined): string | null` (cookie `hm_member`, formato `id.hmac`).
  - `identify(db, { memberId, digits, ip }): Promise<{ ok: true } | { ok: false; reason: 'wrong_digits' | 'rate_limited' | 'not_found' }>` — registra tentativa errada em `identify_attempts` com chaves `m:<id>` e `ip:<ip>`.
  - `submitResponse(db, { slug, memberId?: string, guest?: {name, phone}, answers }): Promise<{ ok: true; total_cents: number } | { ok: false; status: 400|403|404|409; errors?: Record<string,string> }>`
  - Rotas: `GET /api/members/search?q=` → `{id,name,groups}[]` (máx 10, `ilike`, sem acento via `unaccent`); `POST /api/identify` `{memberId,digits}` ou `{token}` → seta cookie; `POST /api/e/[slug]/respond` `{answers, guest?}` → usa cookie para `memberId`.

- [ ] **Step 1: Testes que falham** (usar fake de `db` em memória, não Supabase real)
```ts
expect(verifyMemberCookie(signMemberId('abc'))).toBe('abc')
expect(verifyMemberCookie(signMemberId('abc').replace(/.$/, 'x'))).toBeNull()
// identify: dígitos certos → ok; errados → wrong_digits; 5 erros em 15 min → 6ª tentativa (mesmo certa) rate_limited
// homônimos: dois "João Silva" com finais 1111 e 2222 → memberId do segundo + '1111' falha
// submitResponse 2x mesmo membro → 1 linha, answers da 2ª
// evento closed → 409; evento draft → 404; sem cookie e sem guest → 403
// guest com telefone de membro ativo → 409 (pede para se identificar como membro)
```
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar libs e rotas. Habilitar extensão `unaccent` na migration `0002_search.sql`. Rotas pegam IP de `x-forwarded-for`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: identificação de membro e envio de resposta`.

### Task 6: Formulário público `/e/[slug]`

**Files:**
- Create: `src/app/e/[slug]/page.tsx` (server: carrega evento + membro do cookie + resposta existente), `src/app/e/[slug]/form.tsx` (client), `src/components/identify-step.tsx`, `src/components/field-input.tsx`

**Interfaces:**
- Consumes: rotas da Task 5, `verifyMemberCookie`, tipos `Field`.

- [ ] **Step 1:** Página: capa, título, descrição, data/local. Estados: (a) não identificado → `IdentifyStep` (busca com debounce 250 ms, nome + grupos, campo de 4 dígitos `inputMode="numeric"`, link "Não estou na lista" → nome + celular); (b) identificado → "Respondendo como X · não é você?" (limpa o cookie) + campos; (c) já respondeu → resumo + total + botão editar; (d) evento fechado → aviso, sem formulário.
- [ ] **Step 2:** `?t=<token>` na URL → servidor chama a lógica de token, seta cookie e redireciona para `/e/<slug>` sem o token.
- [ ] **Step 3:** Visual Hunimark (azul `#1e6bff`-ish sobre fundo escuro, como a capa), mobile-first, botões ≥ 44 px, labels associados, foco visível. Metadata Open Graph com título e capa (preview bonito no WhatsApp).
- [ ] **Step 4:** Verificar no navegador (built-in browser, viewport mobile) os 4 estados com o evento de exemplo e 2 membros de teste; nenhum telefone aparece nas respostas de rede da busca.
- [ ] **Step 5:** Commit `feat: formulário público`.

### Task 7: Painel admin

**Files:**
- Create: `src/lib/event-stats.ts`, `src/lib/csv.ts`, `src/app/admin/**`, `src/middleware.ts`
- Test: `src/lib/event-stats.test.ts`, `src/lib/csv.test.ts`

**Interfaces:**
- Consumes: tabelas, tipos `Field`.
- Produces:
  - `eventStats(activeMembers: {id,name,groups}[], responses: {member_id,answers,total_cents,paid,guest_name}[], fields: Field[]): { confirmed: number; declined: number; pending: {id,name,groups}[]; guests: number; byOption: Record<string, number>; expected_cents: number; paid_cents: number; responseRate: number }`
  - `toCsv(rows: Record<string, unknown>[]): string` (`;` separador, BOM UTF-8 para o Excel abrir com acento).

- [ ] **Step 1: Testes que falham** — 5 ativos, 2 confirmaram (kart, ambos), 1 "não vou", 1 convidado (kart): `confirmed 2`, `declined 1`, `pending.length 2`, `guests 1`, `byOption {kart:2, ambos:1, nao:1}` (convidados contam em byOption e expected_cents), `expected_cents 49000`, `responseRate 0.6`. Membro inativo que respondeu conta em confirmed mas não no denominador. CSV com `;` dentro de valor sai entre aspas.
- [ ] **Step 2:** `npm test` → FAIL; implementar; `npm test` → PASS.
- [ ] **Step 3:** Auth: login por link mágico do Supabase em `/admin/login`; `isAdmin(email: string | undefined): boolean` em `src/lib/admin.ts` (testado: case-insensitive, espaços na lista); middleware bloqueia `/admin/*` se `!isAdmin(sessão.email)`.
- [ ] **Step 4:** Telas seguindo o painel-base (invocar skill `adaptar-template` para kit visual): lista de eventos; evento (cards, totais por opção, tabela de respostas com toggle pago, aba Faltam com filtro por grupo + "copiar nomes" + "copiar links pessoais", exportar CSV, abrir/fechar); membros (lista, grupos, status, nome editável, copiar link pessoal).
- [ ] **Step 5:** Verificar no navegador cada tela com dados de teste. Commit `feat: painel admin`.

### Task 8: Skills de operação, configuração e deploy

**Files:**
- Create: `CLAUDE.md`, `README.md`, `.claude/skills/configurar/SKILL.md`, `.claude/skills/criar-evento/SKILL.md`, `.claude/skills/sincronizar-membros/SKILL.md`, `.claude/skills/quem-falta/SKILL.md`, `scripts/pending.ts`

**Interfaces:**
- Consumes: `members:sync`, `event:upsert`, `eventStats`.
- Produces: `npm run pending <slug>` → imprime confirmados/faltam por grupo e links pessoais dos que faltam (base da fase 3 do WhatsApp).

- [ ] **Step 1:** `CLAUDE.md` curto: o que é o projeto, regras (nunca commitar `sync/` nem `.env*`, nunca mostrar telefone fora do painel), lista das skills.
- [ ] **Step 2:** `/criar-evento`: pergunta o que faltar (data, local, horário, perguntas, valores, prazo), mostra resumo para o operador aprovar, escreve `events/<slug>.json` + capa em `events/covers/` (imagem enviada ou gerada), roda `event:upsert`, devolve o link geral e um texto pronto para o grupo.
- [ ] **Step 3:** `/sincronizar-membros`: passos do spike (Task 0) no Claude in Chrome → `sync/members-<data>.json` → `members:sync --dry-run` → mostra report → confirma → roda.
- [ ] **Step 4:** `/quem-falta`: roda `npm run pending <slug>` e apresenta a lista.
- [ ] **Step 5:** `/configurar` (primeira vez, guiada, em português simples): checa Node/npm → `npm install` → guia criação do projeto Supabase (pelo MCP Supabase se conectado, senão passo a passo no site) → aplica migrations → gera `MEMBER_COOKIE_SECRET` → escreve `.env.local` → guia deploy na Vercel (importar repo do GitHub, colar variáveis) → configura redirect do Auth → primeiro `/sincronizar-membros`. Idempotente: pula o que já existe.
- [ ] **Step 6:** `README.md` para leigo: o que é, instalar Claude Code, clonar, rodar `/configurar`, exemplos de pedidos.
- [ ] **Step 7:** Deploy de teste na Vercel (conta de teste do Luan) seguindo o próprio `/configurar`; ponta a ponta: sync real → evento kart → responder pelo celular (link geral e pessoal) → painel mostra confirmado e faltantes; `npm run pending` bate com o painel.
- [ ] **Step 8:** Commit `feat: skills de operação, configuração e deploy`.
