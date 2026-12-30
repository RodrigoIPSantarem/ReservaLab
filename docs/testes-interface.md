# Testes da interface

Lista de verificação do site: o que se faz, o que tem de acontecer e a captura que o mostra. As regras de negócio já são testadas automaticamente na API (`npm test`). Aqui confirma-se o que a pessoa vê.

**Como repetir:** ligar a base de dados, correr `npm run seed`, a API e o site, como no [README](../README.md#instalação-configuração-e-execução), e seguir os passos. As contas são as de demonstração.

**Resultado de 27 de dezembro de 2026:** 21 de 21, no Google Chrome, sobre o commit `3eca506`. Os passos foram executados por um guião (Playwright) preparado e corrido pela IA, que também tirou as primeiras capturas (ver [`IA.md`](IA.md)).

**Repetidos à mão:** Rodrigo Silva, de 28 a 30 de dezembro de 2026, no browser Brave. As capturas e o vídeo das tabelas são dessa repetição.

**Capturas da IA:** as ligações marcadas com "IA" são as capturas de 27 de dezembro, feitas pela IA. Ficam ao lado das outras porque o ecrã se vê mais perto.

## Estados do ecrã

| N.º | Passos | Tem de acontecer | Captura |
| --- | --- | --- | --- |
| I01 | Abrir o Catálogo, filtrar por tipo e pesquisar "labor" | O filtro esconde os outros tipos; a pesquisa mostra só o Laboratório 3.02 | [01](evidencias/interface/01-catalogo-v3.png) ([IA](evidencias/interface/01-catalogo.png)) |
| I02 | Pesquisar "zzz" | Aparece "Nenhum recurso encontrado." | [02](evidencias/interface/02-vazio-v3.png) ([IA](evidencias/interface/02-vazio.png)) |
| I03 | Abrir o Catálogo com a ligação lenta | Aparece "A carregar..." até chegarem os dados | [03](evidencias/interface/03-carregar-v3.png) ([IA](evidencias/interface/03-carregar.png)) |
| I04 | Desligar a API e abrir o Catálogo; ligar a API e carregar em "Tentar de novo" | Mostra o erro; depois mostra os recursos sem recarregar a página | [04](evidencias/interface/04-errov2.png) ([IA](evidencias/interface/04-erro.png)) |
| I21 | Abrir um endereço que não existe | Página 404 com ligação para o início | [22](evidencias/interface/22-404v2.png) ([IA](evidencias/interface/22-404.png)) |

## Contas e permissões

| N.º | Passos | Tem de acontecer | Captura |
| --- | --- | --- | --- |
| I05 | Criar conta com uma palavra-passe curta e outra diferente ao repetir | Cada erro aparece junto do seu campo | [05](evidencias/interface/05-registo-erros-v3.png) ([IA](evidencias/interface/05-registo-erros.png)) |
| I06 | Entrar com a palavra-passe errada | "Email ou palavra-passe incorretos.", sem dizer qual dos dois | [06](evidencias/interface/06-entrar-errado-v3.png) ([IA](evidencias/interface/06-entrar-errado.png)) |
| I07 | Sem sessão, clicar num bloco livre da grelha e entrar | Vai para Entrar e depois volta ao mesmo recurso | [07](evidencias/interface/07-redirecionamento.mp4) (vídeo) |
| I17 | Com um estudante, abrir `/admin/recursos` | "Não tem permissão para ver esta página." | [18](evidencias/interface/18-sem-permissao-v2.png) ([IA](evidencias/interface/18-sem-permissao.png)) |

## Reservas

| N.º | Passos | Tem de acontecer | Captura |
| --- | --- | --- | --- |
| I08 | Reservar a Sala 1.05 para 99 pessoas | O erro da capacidade aparece no campo, e o formulário não se perde | [08](evidencias/interface/08-reserva-errov2.png) ([IA](evidencias/interface/08-reserva-erro.png)) |
| I09 | Corrigir para 4 pessoas e reservar | O bloco fica verde, com "Aprovada" | [09](evidencias/interface/09-reserva-aprovadav2.png) ([IA](evidencias/interface/09-reserva-aprovada.png)) |
| I10 | Abrir o formulário e, antes de enviar, outra pessoa reservar o mesmo horário | "Já existe uma reserva neste horário." | [10](evidencias/interface/10-conflitov2.png) ([IA](evidencias/interface/10-conflito.png)) |
| I11 | Com um estudante que já tem duas reservas ativas, fazer outra | "Só pode ter 2 reservas ativas ao mesmo tempo." | [11](evidencias/interface/11-limitev2.png) ([IA](evidencias/interface/11-limite.png)) |
| I16 | Em As minhas reservas, cancelar uma e confirmar | Aparece "Reserva cancelada."; a reserva fica nas próximas, com o estado "Cancelada" | [17](evidencias/interface/17-minhas-reservasv2.png) ([IA](evidencias/interface/17-minhas-reservas.png)) |

## Em tempo real

| N.º | Passos | Tem de acontecer | Captura |
| --- | --- | --- | --- |
| I12 | Abrir o Laboratório 3.02 em dois browsers e fazer um pedido num deles | No outro, o horário fica "Ocupado" sem recarregar e sem dizer de quem é | [12](evidencias/interface/12-grelha-ao-vivov2.png) ([IA](evidencias/interface/12-grelha-ao-vivo.png)) |
| I13 | Desligar a API com a grelha aberta e voltar a ligá-la | Mostra "A ligar..." e depois "Em direto" | [13](evidencias/interface/13-a-ligarv2.png) ([IA](evidencias/interface/13-a-ligar.png)) |
| I15 | Com o ADMIN, rejeitar o pedido do I12 | O estudante vê o aviso com o motivo, e o bloco fica livre | [16](evidencias/interface/16-aviso-decisaov2.png) ([IA](evidencias/interface/16-aviso-decisao.png)) |

## Páginas do técnico

| N.º | Passos | Tem de acontecer | Captura |
| --- | --- | --- | --- |
| I14 | Em Pedidos, rejeitar com o motivo "ok" | Pede pelo menos 5 caracteres e não rejeita | [14](evidencias/interface/14-pedidosv2.png) ([IA](evidencias/interface/14-pedidos.png)), [15](evidencias/interface/15-motivo-curtov2.png) ([IA](evidencias/interface/15-motivo-curto.png)) |
| I18 | Em Recursos, criar "sala 1.05" e depois "Sala de testes", as duas com capacidade 10 | O primeiro é recusado, porque o nome já existe; o segundo aparece na tabela | [19](evidencias/interface/19-nome-repetidov2.png) ([IA](evidencias/interface/19-nome-repetido.png)) |
| I19 | Abrir Utilizadores | Lista as contas, sem deixar mudar o próprio papel | [20](evidencias/interface/20-utilizadoresv2.png) ([IA](evidencias/interface/20-utilizadores.png)) |

## Telemóvel

| N.º | Passos | Tem de acontecer | Captura |
| --- | --- | --- | --- |
| I20 | Abrir a grelha num ecrã de 375 px | Mostra um dia de cada vez, e a página não fica mais larga do que o ecrã | [21](evidencias/interface/21-telemovelv2.png) ([IA](evidencias/interface/21-telemovel.png)) |
