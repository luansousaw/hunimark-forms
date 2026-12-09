# Banco de dados

O Hunimark Forms guarda tudo num banco **Postgres** (o projeto usa o **Supabase**, que tem plano gratuito). Este arquivo é o guia do banco: o que existe, como criar e como atualizar. O Claude lê isto na hora de configurar.

> **Regra de ouro:** só o servidor do site acessa o banco (com a chave `SUPABASE_SERVICE_ROLE_KEY`). As tabelas têm RLS ligado e **nenhuma policy**, então ninguém acessa pelo navegador. Nunca cole essa chave no chat nem no GitHub.

## Tabelas (todas começam com `hm_`)

| Tabela | Para quê |
|---|---|
| `hm_members` | Base de membros: `name`, `phone` (opcional, formato +55…), `groups` (lista, ex.: Terça), `status` (`active`/`inactive`), `personal_token` (link pessoal) |
| `hm_events` | Eventos: `slug`, título, subtítulo, descrição, data, local, capa, status (`draft`/`open`/`closed`), prazo e `fields` (as perguntas, em JSON) |
| `hm_responses` | Respostas. Se o nome bateu com um membro: `member_id`. Se não: `guest_name` (sem vínculo, o organizador vincula no painel). `typed_name` guarda o que a pessoa digitou. `answers`, `total_cents`, `paid` |
| `hm_identify_attempts` | Contador de tentativas de login do painel (bloqueia depois de 5 erros em 15 minutos) |

Bucket de arquivos: `hm-covers` (público) para as capas dos eventos.

O prefixo `hm_` existe para o Hunimark Forms poder dividir um projeto Supabase com outros sistemas sem misturar nada.

## Criar o banco do zero

1. Em supabase.com, crie um projeto (região **São Paulo** é a mais rápida). Anote a **URL**, a chave **anon** e a chave **service_role** (Project Settings → API).
2. Aplique os arquivos de [`supabase/migrations/`](../supabase/migrations) **na ordem numérica**:
   1. `0001_init.sql` — tabelas, segurança e bucket
   2. `0002_event_card.sql` — subtítulo e texto de valor do evento
   3. `0003_name_matching.sql` — identificação por nome (telefone opcional, nome digitado, índice de respostas sem vínculo)
   4. (arquivos futuros: continue na ordem)
3. Como aplicar cada arquivo (escolha um):
   - **Painel do Supabase:** SQL Editor → New query → cole o conteúdo do arquivo → Run. É o caminho mais simples.
   - **Pelo Claude:** se o MCP do Supabase estiver conectado no seu Claude Code, peça "aplique as migrações da pasta supabase/migrations".
   - **Supabase CLI:** `supabase link` e `supabase db push`.
4. Confira no Table Editor: devem existir `hm_members`, `hm_events`, `hm_responses` e `hm_identify_attempts`.
5. Preencha o `.env.local` (veja `.env.example`) com a URL e as chaves.

## Atualizar um banco que já existe

Se você já usava uma versão anterior, aplique só os arquivos novos, na ordem. Os arquivos usam `if not exists` / `drop ... if exists` e podem ser repetidos sem estragar nada. A `0003` **apaga** a função antiga `hm_search_members` e troca o índice de respostas de convidados; não apaga dados de membros, eventos ou respostas.

## Usar outro banco (não Supabase)

O acesso ao banco fica concentrado em poucos arquivos, então dá para trocar:
- `src/lib/stores.ts` e `src/lib/admin-data.ts` (consultas do site e do painel)
- `src/app/admin/actions.ts` (ações do painel)
- `scripts/*.ts` (sincronizar membros, publicar evento, relatório)
- `src/lib/supabase/server.ts` (cliente)

A lógica de negócio (`src/lib/*.ts`, com testes) não conhece o banco, só interfaces. Peça ao Claude: *"troque o Supabase por <seu banco> mantendo as tabelas descritas em docs/banco-de-dados.md"*.

## Dados de teste

`npm run limpar-teste -- --yes` apaga **todos** os membros, eventos e respostas (e as capas). Só use antes de começar de verdade.
