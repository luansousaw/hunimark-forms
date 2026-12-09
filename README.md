# Hunimark Forms

Confirmação de presença nos eventos do Hunimark, ligada à lista de membros. Você descreve o evento para o Claude, ele cria o formulário e te devolve o link para mandar nos grupos. Depois é só perguntar **"quem falta?"**.

## O que você consegue fazer
- **Criar um evento conversando:** "Cria o evento do kart dia 12/12 às 17h no Kart Park SJP, kart R$ 150 e churrasco R$ 40."
- **Ver quem falta:** "Quem ainda não respondeu o kart?" — por grupo (Terça, Quinta…), com o link pessoal de cada um para cobrar.
- **Atualizar os membros:** "Sincroniza os membros" — o Claude lê os grupos da comunidade no seu WhatsApp Web.
- **Painel** no navegador (`/admin`): confirmados, faltantes, quem pagou, exportar para Excel.

## Para o membro
Abre o link → digita o nome → confirma com os 4 últimos dígitos do celular → responde. Da próxima vez o celular já é lembrado. Quem recebe o link pessoal nem precisa se identificar.

## Começar (uma vez só)
1. Instale o [Claude Code](https://claude.com/claude-code) e o [Node.js](https://nodejs.org) (versão LTS).
2. Baixe este repositório e abra a pasta no Claude Code.
3. Digite **`/configurar`** e siga os passos (uns 20 minutos: banco no Supabase, chaves e site no ar na Vercel).
4. Para a sincronização pelo WhatsApp: Chrome com a extensão **Claude in Chrome** e o WhatsApp Web aberto.

## Pedidos úteis
| Você diz | O Claude faz |
|---|---|
| `/criar-evento` ou "cria um evento…" | monta o formulário, mostra o resumo, publica e te dá o link |
| `/quem-falta` ou "quem falta no kart?" | lista quem não respondeu, por grupo, com links pessoais |
| `/sincronizar-membros` | lê os grupos do WhatsApp e atualiza quem entrou/saiu |
| "fecha as respostas do kart" | encerra o formulário |
