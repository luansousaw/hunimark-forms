# Hunimark Forms

Confirmação de presença nos eventos do Hunimark (kart, churrasco, mastermind…), ligada à lista de membros.
Você descreve o evento para o Claude, ele cria o formulário e devolve o link para mandar nos grupos.
Depois é só perguntar **"quem falta?"**, chamar cada pessoa no WhatsApp e imprimir a lista para o dia do evento.

## O que dá para fazer

| Quero… | Como |
|---|---|
| Criar um evento | Diga ao Claude: *"cria o evento do kart dia 12/12 às 17h no Kart Park, kart R$ 150 e churrasco R$ 40"* (skill `/criar-evento`) |
| Ver quem falta responder | *"Quem falta no kart?"* (skill `/quem-falta`) ou aba **Faltam** no painel |
| Chamar quem não respondeu | Aba **Faltam** → botão verde **WhatsApp** em cada nome: abre a conversa com a mensagem pronta e o link pessoal da pessoa |
| Imprimir / salvar PDF | No evento, botões **PDF confirmados** (com coluna "Presente" para marcar na entrada) e **PDF lista completa** (confirmados com respostas + quem não confirmou com a tag "Não confirmado") |
| Planilha | Botão **Exportar CSV** (abre no Excel) |
| Marcar quem pagou | Aba **Membros** do evento → botão "Não pago / Pago" |
| Fechar as respostas | Botão **Encerrar respostas** (ou o prazo `closes_at` do evento) |
| Atualizar membros | *"Sincroniza os membros"* (skill `/sincronizar-membros`): WhatsApp, planilha, outro sistema ou manual |

**Para o membro:** abre o link → digita **nome e sobrenome** → responde. Sem login, sem senha, sem código.
O sistema procura esse nome na lista de membros. Se não achar com certeza, a resposta fica "sem vínculo" e o organizador vincula no painel. Quem recebe o **link pessoal** (botão WhatsApp) nem precisa digitar o nome.
Todo mundo é tratado como gente de confiança: o objetivo é facilidade, não segurança.

> **Este projeto é um ponto de partida.** Está pronto para usar, mas foi feito para o Álvaro e o Claude dele adaptarem: textos, visual, perguntas, base de membros, banco de dados e mensagens de WhatsApp podem ser mudados conversando com o Claude. Veja [`CLAUDE.md`](CLAUDE.md) para saber onde mexer.

---


## Ver o sistema sem banco (modo demonstração)

Quer só olhar as telas, sem criar conta nem banco? Depois do `npm install`:

```
npm run demo
```

Abre em `http://localhost:4317/e/kart-dez-2026` (formulário) e `http://localhost:4317/admin` (painel, sem senha), com o evento do kart e os membros de exemplo que já estão no repositório (`events/exemplo-kart.json`, `examples/membros-exemplo.json`). Tudo fica só na memória e some ao reiniciar. Também liga sozinho no `npm run dev` se as chaves do banco ainda não estiverem no `.env.local`; um aviso amarelo no topo mostra que é demonstração. Em produção ele **nunca** liga sozinho.


## Instalação (uma vez só, uns 30 minutos)

Você vai precisar de contas gratuitas no **GitHub** (guarda o código e alimenta a Vercel), no **Supabase** (banco de dados) e na **Vercel** (colocar o site no ar). O `/configurar` avisa na hora certa; se ainda não tiver alguma, crie quando ele pedir.

### 1. Programas no seu computador
1. Instale o **Node.js** (versão LTS): <https://nodejs.org>
2. Instale o **Claude Code**: <https://claude.com/claude-code>
3. Instale o **Git**: <https://git-scm.com/downloads>

### 2. Ter o projeto no seu computador
**Se recebeu um arquivo zip:** descompacte (clique direito → Extrair tudo) numa pasta fácil de achar, por exemplo `Documentos\hunimark-forms`. Abra o terminal **dentro** dessa pasta (no Windows: abra a pasta, clique na barra de endereço, digite `powershell` e Enter) e rode:

```
claude
```

**Se recebeu acesso ao repositório no GitHub:** no terminal, troque `DONO` pelo usuário de quem enviou:

```
git clone https://github.com/DONO/hunimark-forms.git
cd hunimark-forms
claude
```

### 3. Pedir para o Claude configurar tudo
Dentro do Claude Code, digite:

```
/configurar
```

O Claude vai guiar cada passo, uma coisa por vez: instalar as dependências, criar o banco no Supabase, preencher o arquivo `.env.local`, colocar o site no ar na Vercel e deixar pronto para o primeiro evento.
Ele vai pedir que **você mesmo** cole as chaves secretas no arquivo (elas nunca devem ser coladas no chat).

> **Resumo do que o `/configurar` faz** (caso queira conferir ou fazer manualmente, os passos detalhados estão em [`.claude/skills/configurar/SKILL.md`](.claude/skills/configurar/SKILL.md)):
> 1. `npm install`
> 2. Cria um projeto no Supabase e aplica os arquivos de `supabase/migrations/` na ordem (`0001`, `0002`, `0003`…). Tudo sobre o banco está em [`docs/banco-de-dados.md`](docs/banco-de-dados.md).
> 3. Cria o `.env.local` a partir do `.env.example`.
> 4. Cria **o seu repositório privado no GitHub** com estes arquivos (necessário para a Vercel publicar), importa na Vercel, cadastra as mesmas variáveis e publica.
> 5. Atualiza `NEXT_PUBLIC_SITE_URL` com o endereço final e republica.

### 4. Testar com dados de exemplo (opcional, recomendado)
```
npm run members:sync -- examples/membros-exemplo.json
npm run event:upsert -- events/exemplo-kart.json
```
Abra o link impresso, responda digitando **Ana Teste** (e depois um nome que não está na lista, para ver o "sem vínculo") e veja em `/admin`.
Quando terminar, apague tudo com:
```
npm run limpar-teste -- --yes
```

### 5. Trazer os membros de verdade
Você escolhe a fonte: **comunidade do WhatsApp**, **planilha** (CSV/Google Sheets), **outro banco ou sistema**, ou **manual** no painel. Diga ao Claude: **"sincroniza os membros"** e ele pergunta qual prefere. Todas mostram um resumo (novos, saíram, sem telefone) e só gravam depois do seu OK. Guia completo: [`docs/base-de-membros.md`](docs/base-de-membros.md).

---

## Uso no dia a dia

1. **Criar o evento:** `/criar-evento` e descreva. O Claude mostra um resumo, você aprova, ele publica e devolve o **link geral** + um texto pronto para colar nos grupos.
2. **Acompanhar:** abra `https://SEU-SITE/admin` (senha = `ADMIN_PASSWORD` do seu `.env.local` e da Vercel).
3. **Cobrar quem falta:** aba **Faltam** → botão **WhatsApp** de cada pessoa.
4. **No dia:** **PDF confirmados** para a lista de presença.
5. **Depois:** marque quem pagou e encerre as respostas.

### Capa do evento
Uma imagem horizontal (ideal 1600×900) com o assunto na metade de cima. No celular o cartão é quadrado (foto limpa em cima, degradê e textos embaixo); no computador é horizontal (foto à direita, textos à esquerda). Mande a imagem ao Claude ou peça para ele gerar uma.

---

## Problemas comuns

| Sintoma | O que fazer |
|---|---|
| "Senha incorreta" no painel | A senha é a `ADMIN_PASSWORD`. Na Vercel, confira em Settings → Environment Variables e faça **Redeploy** depois de mudar. |
| Links saem com `localhost` | `NEXT_PUBLIC_SITE_URL` está errado. Ajuste (no `.env.local` e na Vercel) e republique. |
| A resposta de alguém aparece em **Sem vínculo** | O nome digitado não bateu com um membro (ou bateu com dois). Abra a aba **Sem vínculo** do evento e escolha o membro certo em **Vincular**. Para evitar, deixe nomes completos na base. |
| "Muitas tentativas" no painel | 5 senhas erradas em 15 minutos bloqueiam o login do `/admin`. Aguarde 15 minutos. |
| Sincronização aborta dizendo que muitos membros sairiam | Provavelmente um grupo não foi lido por inteiro. Confira os grupos antes de forçar. |
| Algo quebrou depois de atualizar | Rode `npm install` e `npm test`. Se persistir, peça ao Claude para investigar. |

## Segurança (resumo)
- Os dados ficam só no **seu** Supabase. As tabelas começam com `hm_` e não têm acesso público: só o servidor, com a chave secreta, lê e grava.
- **Nunca** coloque `.env.local` ou a pasta `sync/` (telefones) no GitHub. Já estão no `.gitignore`.
- O formulário público **nunca mostra telefones**: a busca devolve só nomes e grupos.
- O valor a pagar é sempre calculado no servidor.
- Quem tem a senha do `/admin` vê nomes e celulares dos membros; compartilhe com cuidado.

## Para quem for mexer no código
- Next.js 15 (App Router) + Tailwind 4 + Supabase. Testes com `npm test`; desenvolvimento com `npm run dev` (abre em <http://localhost:3000>).
- Regras de negócio puras e testadas em `src/lib/`. Persistência em `src/lib/stores.ts`.
- Comandos: `event:upsert`, `members:sync`, `pending`, `limpar-teste` (veja `package.json`).
- Banco: [`docs/banco-de-dados.md`](docs/banco-de-dados.md). Membros: [`docs/base-de-membros.md`](docs/base-de-membros.md).
- Decisões de projeto: `docs/superpowers/specs/` e plano em `docs/superpowers/plans/` (o fluxo de identificação do documento original foi substituído por nome e sobrenome).
- Instruções para o Claude neste repositório: [`CLAUDE.md`](CLAUDE.md) e `.claude/skills/`.
