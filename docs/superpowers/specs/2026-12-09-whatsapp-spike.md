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
