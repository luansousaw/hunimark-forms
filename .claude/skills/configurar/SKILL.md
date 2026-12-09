---
name: configurar
description: Configuração inicial do Hunimark Forms numa máquina ou conta nova — instala, cria o banco no Supabase, gera as chaves, publica o site na Vercel e faz a primeira sincronização de membros. Use quando pedirem "configurar", "instalar", "primeira vez", "colocar no ar", ou quando faltar o arquivo .env.local.
---

# Configurar (primeira vez)

Fale em português simples, um passo por vez, e confirme cada passo antes do próximo. Pule o que já estiver pronto (rode de novo sem medo).

## 1. Ferramentas
- `node -v` deve ser 20 ou mais. Se não tiver, oriente instalar o Node LTS de nodejs.org.
- `npm install`.

## 2. Banco (Supabase)
1. O operador precisa de uma conta em supabase.com e de um projeto (plano grátis serve; região São Paulo `sa-east-1` é a mais rápida para o Brasil). Se o MCP do Supabase estiver conectado, liste os projetos e pergunte qual usar; se não, peça para criar no site e dizer o nome.
   - Pode ser um projeto que já tem outras coisas: todas as tabelas daqui começam com `hm_` e não mexem no resto.
2. Aplique **todos** os arquivos de `supabase/migrations/`, em ordem numérica (`0001_init.sql`, `0002_event_card.sql`, …), pelo MCP `apply_migration` ou pedindo ao operador que cole cada um no SQL Editor do Supabase e rode. Se já aplicou algum antes, o SQL é seguro para repetir (`if not exists`); em caso de erro de "já existe", pule aquele arquivo.
3. Confirme: devem existir `hm_members`, `hm_events`, `hm_responses`, `hm_identify_attempts`. Detalhes e alternativas (SQL Editor, CLI, outro banco): `docs/banco-de-dados.md`.

## 3. Arquivo `.env.local`
Copie `.env.example` para `.env.local` e preencha:
- `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase → Project Settings → API (pode buscar pelo MCP).
- `SUPABASE_SERVICE_ROLE_KEY`: chave **secreta** (Project Settings → API Keys → secret). **O operador cola ele mesmo** no arquivo; não peça para colar no chat.
- `MEMBER_COOKIE_SECRET`: gere com `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- `ADMIN_PASSWORD`: senha do painel. Peça para o operador escolher e escrever ele mesmo no arquivo (longa).
- `NEXT_PUBLIC_SITE_URL`: `http://localhost:3000` por enquanto.

Teste: `npm run dev` → abrir `http://localhost:3000/admin`.

## 4. Publicar (Vercel)
1. A Vercel publica a partir de um repositório do GitHub **do operador**. Verifique com `git remote -v`:
   - Se `origin` já aponta para um repositório que o operador controla, siga.
   - Se não há `.git` (veio de zip) ou `origin` aponta para o repositório de outra pessoa, crie o dele:
     - Peça que crie/entre na conta em github.com. Com o GitHub CLI (`gh --version`; se faltar, oriente instalar de cli.github.com e rodar `gh auth login`), rode **com o OK do operador**: `git init -b main` (se não houver `.git`), `git add -A`, `git commit -m "Primeira versão"` e `gh repo create hunimark-forms --private --source . --remote origin --push`.
     - Sem o GitHub CLI: peça que crie em github.com/new um repositório **privado** vazio chamado `hunimark-forms` e cole a URL; então `git remote add origin <URL>` (ou `set-url`), `git init`/`add`/`commit` se necessário e `git push -u origin main`.
   - **Nunca** envie `.env.local` ou a pasta `sync/` (o `.gitignore` já cobre; confira com `git status` antes do primeiro push).
2. vercel.com → Add New Project → importar o repositório → framework Next.js.
3. Em Environment Variables, cadastrar as mesmas variáveis do `.env.local`, com `NEXT_PUBLIC_SITE_URL` = endereço final do site (ex.: `https://eventos.hunimark.com.br` ou o `.vercel.app`).
4. Deploy. Depois de mudar `NEXT_PUBLIC_SITE_URL`, fazer **Redeploy**.
5. Atualize `NEXT_PUBLIC_SITE_URL` no `.env.local` também, para os links que o Claude imprime saírem certos.
6. (Opcional) domínio próprio: Vercel → Settings → Domains.

## 5. Primeiros dados
- Rode a skill `/sincronizar-membros`.
- Teste com os exemplos: `npm run members:sync -- examples/membros-exemplo.json` e `npm run event:upsert -- events/exemplo-kart.json`. Abra o link no celular, responda digitando "Ana Teste" (e depois um nome que não existe, para ver a aba "Sem vínculo") e veja no `/admin`.
- **Antes de usar de verdade**, apague os exemplos (com o OK do operador): `npm run limpar-teste -- --yes`. Isso apaga todos os membros, eventos e respostas das tabelas `hm_`.
- Depois: `/sincronizar-membros` com os dados reais (o operador escolhe a fonte; veja `docs/base-de-membros.md`).
