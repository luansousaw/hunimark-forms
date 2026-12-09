# Hunimark Forms

Formulários de confirmação de presença para as experiências do Hunimark (kart, churrasco, mastermind…), cruzados com a lista oficial de membros: mostra quem confirmou e **quem ainda falta**.

Quem opera normalmente não é técnico: fale em português simples, peça OK antes de publicar ou sincronizar, e esconda detalhes técnicos que não forem necessários.

## Skills
- `/configurar` — primeira instalação (banco, chaves, site no ar).
- `/criar-evento` — cria/edita evento e devolve o link para os grupos.
- `/sincronizar-membros` — atualiza membros a partir dos grupos do WhatsApp (ou planilha).
- `/quem-falta` — resumo de um evento e links pessoais de quem não respondeu.

## Como funciona
- Formulário público: `/e/<slug>`. O membro busca o nome e confirma com os **4 últimos dígitos do celular**; o celular fica lembrado por 1 ano. Link pessoal `/e/<slug>?t=<token>` pula a identificação. "Não estou na lista" responde como convidado.
- Painel: `/admin` (senha em `ADMIN_PASSWORD`): eventos, faltantes por grupo com botão WhatsApp (link `wa.me` com mensagem pronta), pagamento, CSV, impressão/PDF (`/admin/imprimir/<slug>?lista=confirmados|completa`) e membros.
- Banco: Supabase, tabelas `hm_*`, sem acesso público (só o servidor, com a service role).
- Comandos: `npm run event:upsert -- events/<slug>.json`, `npm run members:sync -- <arquivo> [--dry-run] [--force]`, `npm run pending -- <slug>`, `npm run limpar-teste -- --yes` (apaga tudo das tabelas hm_, só com OK do operador), `npm test`, `npm run dev`.
- Regras de negócio puras e testadas em `src/lib/` (telefone, validação de respostas, sync, estatísticas).

## Regras
- **Nunca** commitar `.env*` (exceto `.env.example`) nem a pasta `sync/` (telefones).
- Nunca mostrar telefones de membros no chat; no máximo nomes.
- O valor a pagar é sempre calculado no servidor a partir do evento.
- Não remover/renomear `id` de opção que já tem resposta.
- Design e decisões: `docs/superpowers/specs/`.
