# Base de membros

A lista de membros é o que permite saber **quem já respondeu e quem falta**. Quem responde o formulário digita **nome e sobrenome**; o sistema procura esse nome na base. Só o nome é obrigatório para um membro existir. O celular é opcional e serve apenas para o botão de WhatsApp.

Você escolhe como montar e manter a base. Todas as opções terminam no mesmo comando (`npm run members:sync`), que compara a lista nova com a base, mostra o que vai mudar e só grava depois do seu OK. **Ninguém é apagado:** quem sai da lista vira "inativo" (some do "Faltam", mas as respostas antigas continuam).

## Escolha uma fonte

| Fonte | Quando usar | Como |
|---|---|---|
| **A. Comunidade/grupos do WhatsApp** | A lista oficial já está nos grupos e você quer que ela acompanhe quem entra e sai | Diga ao Claude: *"sincroniza os membros"*. Ele lê os grupos no WhatsApp Web (extensão Claude in Chrome) e gera a lista. Veja `.claude/skills/sincronizar-membros/SKILL.md`. Rode na conta de quem está em **todos** os grupos |
| **B. Planilha** (Google Sheets ou Excel) | Você já tem os nomes numa planilha, ou prefere manter à mão | Colunas: **nome** (obrigatória), **telefone**/celular/whatsapp e **grupo**/turma (opcionais). Exporte como **CSV** e rode `npm run members:sync -- membros.csv`. Com Google Sheets: *Arquivo → Compartilhar → Publicar na Web → CSV* e use o link no lugar do arquivo |
| **C. Outro banco ou sistema** (CRM, app, site de associados) | Os membros já estão em outro lugar | Peça ao Claude para ler de lá (consulta, API ou exportação) e gerar um arquivo no formato abaixo. A partir daí é igual às outras |
| **D. Manual** | Poucos ajustes, ou um membro novo | Painel `/admin/membros` → **+ Adicionar membro**; para corrigir um nome, edite direto na lista |

Pode combinar: por exemplo, começar por uma planilha e depois passar a usar o WhatsApp. Quando um nome que já existia sem telefone aparece de novo com telefone, o sistema completa o cadastro em vez de duplicar.

### Formato do arquivo (JSON ou CSV)

```json
[
  { "name": "João Silva", "phone": "+55 41 99999-0000", "group": "Terça" },
  { "name": "Maria Souza" }
]
```

```csv
nome;telefone;grupo
João Silva;41 99999-0000;Terça
Maria Souza;;Quinta
```

Um membro em dois grupos aparece em duas linhas (mesmo telefone ou mesmo nome); os grupos são somados.

### Opções do comando

```
npm run members:sync -- <arquivo ou link> [--dry-run] [--sem-desativar] [--force]
```

- `--dry-run`: só mostra o que mudaria.
- `--sem-desativar`: só adiciona e atualiza (use com listas parciais, como "só os novos desta semana").
- `--force`: grava mesmo se mais de 30% dos membros ativos fossem desativados. Sem isso o comando **aborta**, porque quase sempre é uma lista incompleta.

## Como o nome digitado é associado ao membro

Do mais exato ao mais flexível, ignorando acento e maiúsculas:

1. nome igual;
2. primeiro e último nome iguais (ex.: "João Silva" encontra "João Pedro Silva");
3. todas as palavras do nome digitado aparecem no cadastro (ou o contrário);
4. erro de uma letra em palavras longas (5 letras ou mais) é tolerado.

Só vale se houver **exatamente um** membro no nível. Se houver dois ("Carlos Souza" para "Carlos Souza Lima" e "Carlos Souza Neto") ou nenhum, a resposta é gravada **sem vínculo**: aparece na aba **Sem vínculo** do evento, com um seletor para **vincular ao membro** certo. Quem usa o **link pessoal** (`?t=`, o mesmo do botão WhatsApp) não precisa digitar nada.

Dica: para evitar dúvidas, mantenha nomes completos e diferentes na base (principalmente homônimos).

## Manter atualizado

- Antes de cada evento importante, rode a sincronização (leva poucos minutos).
- Depois de sincronizar, **apague** arquivos temporários de telefones (`sync/` já está no `.gitignore`).
- O painel mostra a data da última sincronização em **Membros**.
