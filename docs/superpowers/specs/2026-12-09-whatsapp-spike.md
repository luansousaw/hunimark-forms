# Spike — leitura dos grupos no WhatsApp Web (2026-12-09)

## O que foi testado
WhatsApp Web (conta WhatsApp Business do Luan) → busca "Hunimark".

## Achados
- A comunidade "Hunimark" visível nessa conta é uma comunidade de teste criada pelo Luan (5 grupos: Avisos, General, Hunimark Curitiba | Futebol | Sexta, Futebol Sexta, MasterMind | Hunimark), com 2 membros por grupo. **Não** é a comunidade real com grupos por dia da semana; essa conta não participa dela.
- O grupo **Avisos** da comunidade mostra "Privacidade do número de telefone: esta conversa oferece mais privacidade para seu número de telefone" → em Avisos os números ficam ocultos. **Não usar Avisos para o sync.**
- Grupos comuns mostram em "Dados do grupo" a lista de participantes (nome do contato salvo ou número). Extração por `document.body.innerText` a partir de "Dados do grupo" funciona; lista longa exige rolar o painel "Ver todos".

## Inconclusivo
Ainda não confirmado se os **grupos por dia da semana** da comunidade real exibem o número dos participantes não salvos como contato (o WhatsApp pode ocultar números em grupos de comunidade).

## Próximo passo
Repetir o teste no WhatsApp de quem está nos grupos reais (Álvaro ou número pessoal do Luan): abrir um grupo de dia → Dados do grupo → Ver todos → anotar se aparece número para quem não é contato.

Plano B (se números ocultos): cadastro inicial pelo próprio formulário (membro informa celular uma vez e o admin aprova) ou exportação de contatos do celular do Álvaro (planilha nome+telefone+grupo) importada pelo mesmo `members:sync`.

O formato de entrada do `members:sync` (`[{name, phone, group}]`) serve para qualquer uma das fontes, então o desenvolvimento segue.

## Decisão (Luan, 2026-12-09)
Os grupos reais ficam em outro WhatsApp e o Luan não está em todos. Desenvolvimento e testes usam membros fictícios (`examples/membros-exemplo.json`). A leitura real dos grupos é feita pelo Álvaro na configuração, com a skill `/sincronizar-membros`, que começa validando se os números aparecem e cai no plano B (planilha nome+telefone+grupo) se não aparecerem.

## Teste 2 — comunidade real (2026-12-09, outro WhatsApp do Luan)
Comunidade **"Hunimark Clube de Curitiba"** (11 grupos). Grupos que o Luan participa: Bate Papo (64 membros), Grupo Quinta, MarketPlace, Mastermind, Pontuação 1x1, Negócio Fechado. **Não participa** de Grupo Terça, Quarta, Sexta, Grupo de pontos ("Grupos em que você pode entrar"). Álvaro Moisés é admin.

Lista completa de membros ("Ver tudo" → painel "Pesquisar membros", lista virtualizada; rolar e ler `[role=listitem]`), formatos encontrados em 64 membros (só contagem, nenhum dado copiado):
- **Contato salvo (~45):** só o nome; o telefone **não aparece na lista** → precisa abrir o contato (clique → "Dados do contato") para ler o número.
- **Não salvo com número visível (~16):** `~apelido` + `+55 …`.
- **Não salvo com número oculto (~7, ~10%):** só `~apelido` → número indisponível no WhatsApp Web.

### Conclusão para `/sincronizar-membros`
1. Rodar no WhatsApp de quem está em **todos** os grupos de dia (Álvaro).
2. Por grupo de dia: abrir Dados do grupo → Ver tudo → rolar a lista; para não salvos, ler o número da própria linha; para salvos, abrir cada contato e ler o número.
3. Quem ficar sem número (oculto) vai para uma lista "sem telefone" no relatório; o Álvaro completa manualmente (ou o membro entra como convidado e o admin vincula depois — fase 2).
