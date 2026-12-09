---
name: sincronizar-membros
description: Atualiza a lista de membros do Hunimark lendo os grupos de dia da semana da comunidade no WhatsApp Web (Claude in Chrome), ou de uma planilha. Use quando pedirem "sincroniza os membros", "atualiza a lista", "entrou gente nova", "fulano saiu do grupo".
---

# Sincronizar membros

Telefones são dados pessoais: **nunca** mostre a lista de telefones no chat, nunca commite a pasta `sync/` e apague o arquivo depois de sincronizar.

## Fonte A — WhatsApp Web (padrão)
Precisa ser o WhatsApp de quem está em **todos** os grupos de dia (normalmente o líder), aberto no Chrome com a extensão Claude.

1. Abra `web.whatsapp.com` (Claude in Chrome). Em Comunidades, abra **Hunimark Clube de Curitiba**.
2. Pergunte ao operador quais grupos contam como "turma" (ex.: Grupo Terça, Grupo Quarta, Grupo Quinta, Grupo Sexta). **Não use o grupo de Avisos** (o WhatsApp esconde os números lá) nem grupos gerais como Bate Papo, a não ser que o operador peça.
3. Para cada grupo de turma: abra o grupo → Dados do grupo → **Ver tudo** (lista de membros). A lista é virtualizada: role até o fim lendo cada `[role=listitem]`.
   - Linha com `~apelido` + `+55 …` → não é contato salvo: use o número da linha e o apelido sem `~` como nome.
   - Linha só com nome → contato salvo: clique no membro, abra os dados do contato, leia o número e volte.
   - Linha só com `~apelido` e sem número → número oculto: anote em "sem telefone".
   - Ignore a linha "Você".
4. O nome do grupo vira o grupo do membro, sem o prefixo (ex.: "HUNIMARK | Grupo Terça" → `Terça`).
5. Salve `sync/members-AAAA-MM-DD.json` no formato:
   ```json
   [{ "name": "João Silva", "phone": "+55 41 99999-0000", "group": "Terça" }]
   ```

## Fonte B — planilha
Se o operador mandar uma planilha/CSV com nome, celular e grupo, converta para o mesmo JSON acima.

## Aplicar
1. Simule e mostre o resumo ao operador:
   ```bash
   npm run members:sync -- sync/members-AAAA-MM-DD.json --dry-run
   ```
   Mostre: quantos novos, quem saiu, quem mudou de grupo, telefones inválidos, e a lista "sem telefone" (só nomes).
2. Se o script **abortar** dizendo que muitos membros seriam desativados, provavelmente algum grupo não foi lido: confira antes. Só use `--force` se o operador confirmar que a saída em massa é real.
3. Com o OK do operador, rode sem `--dry-run`.
4. Apague o arquivo de `sync/`.

Ninguém é apagado: quem saiu dos grupos vira **inativo** (some da busca do formulário e da lista de "faltam"). O nome de quem já existe não é sobrescrito (pode ter sido corrigido no painel).
