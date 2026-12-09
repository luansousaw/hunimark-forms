# Hunimark Forms

Formulários de confirmação de presença para as experiências do Hunimark (kart, churrasco, mastermind…), cruzados com a lista oficial de membros: mostra quem confirmou e **quem ainda falta**.

**Este projeto é um ponto de partida** entregue ao Álvaro (líder do Hunimark) para ele e o Claude dele finalizarem do jeito que acharem melhor. Tudo pode ser ajustado: pergunte o que ele quer mudar, altere o código e os documentos, e mantenha os testes (`npm test`) passando.

Quem opera normalmente não é técnico: fale em português simples, peça OK antes de publicar ou sincronizar, e esconda detalhes técnicos que não forem necessários.

## Skills
- `/configurar` — primeira instalação (banco, chaves, site no ar).
- `/criar-evento` — cria/edita evento e devolve o link para os grupos.
- `/sincronizar-membros` — atualiza a base de membros (WhatsApp, planilha, outro sistema ou manual: pergunte qual).
- `/quem-falta` — resumo de um evento e links pessoais de quem não respondeu.

## Como funciona
- Formulário público: `/e/<slug>`. A pessoa digita **nome e sobrenome** e responde, sem login nem código. O servidor associa o nome a um membro (`src/lib/name-match.ts`: igual → primeiro+último → palavras contidas, tolera 1 letra em palavras longas; só vale se houver exatamente um candidato). Sem correspondência única a resposta fica **sem vínculo** e o organizador vincula no painel. Link pessoal `/e/<slug>?t=<token>` identifica o membro direto.
- Painel: `/admin` (senha em `ADMIN_PASSWORD`): eventos, faltantes por grupo com botão WhatsApp (link `wa.me` com mensagem pronta), pagamento, CSV, impressão/PDF (`/admin/imprimir/<slug>?lista=confirmados|completa`) e membros.
- Banco: Supabase, tabelas `hm_*`, sem acesso público (só o servidor, com a service role). **Tudo sobre o banco está em `docs/banco-de-dados.md`; a base de membros (WhatsApp, planilha, outro sistema, manual) em `docs/base-de-membros.md`.** Mudanças de esquema entram como novos arquivos em `supabase/migrations/` (numerados), nunca editando os antigos.
- **Modo demonstração** (`src/lib/demo.ts`): sem banco, `npm run demo` (ou `npm run dev` sem chaves do Supabase) usa em memória os exemplos do repositório (`events/exemplo-kart.json`, `examples/membros-exemplo.json`); painel sem senha. Em produção só com `DEMO_MODE=1`. Ao mudar uma consulta ao banco em `stores.ts`/`admin-data.ts`/`actions.ts`, mantenha o ramo `isDemo()` equivalente.
- Comandos: `npm run demo`, `npm run event:upsert -- events/<slug>.json`, `npm run members:sync -- <json|csv|link> [--dry-run] [--sem-desativar] [--force]`, `npm run pending -- <slug>`, `npm run limpar-teste -- --yes` (apaga tudo das tabelas hm_, só com OK do operador), `npm test`, `npm run dev`.
- Regras de negócio puras e testadas em `src/lib/` (telefone, validação de respostas, sync, estatísticas).

## Regras
- **Nunca** commitar `.env*` (exceto `.env.example`) nem a pasta `sync/` (telefones).
- Nunca mostrar telefones de membros no chat; no máximo nomes.
- A página pública **nunca lista membros** nem devolve telefones.
- O valor a pagar é sempre calculado no servidor a partir do evento.
- Não remover/renomear `id` de opção que já tem resposta.
- Design e decisões: `docs/superpowers/specs/`.
