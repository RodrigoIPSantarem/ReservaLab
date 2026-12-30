# Registo de utilização de ferramentas de IA

O enunciado do Projeto Aplicado (secção 7) permite usar ferramentas de IA, desde que a utilização seja declarada: que ferramentas, para quê e que contributos relevantes deram. Este ficheiro é o registo detalhado. A declaração do [README](../README.md) resume-o na entrega.

## Regras do grupo

- Até 23 de dezembro, a IA não escrevia código do projeto. **A partir de 24 de dezembro pode gerar código**, por falta de tempo, como o enunciado permite. Cada entrada diz se houve código gerado e em que ficheiros.
- O código gerado só entra no projeto depois de lido, testado e compreendido por quem o vai defender.
- A ajuda de IA é mencionada na descrição do pull request.
- Todo o código e todas as decisões têm de ser compreendidos e explicáveis pelos dois membros, incluindo as partes em que houve ajuda de IA.
- Cada utilização relevante é registada aqui no próprio dia, por quem a fez.

As regras completas estão em [`PLANO.md`](PLANO.md).

## Como registar

Uma entrada por utilização relevante (uma conversa ou sessão com um objetivo), da mais antiga para a mais recente. Copiar o modelo:

```markdown
### AAAA-MM-DD — Nome — Ferramenta

- **Finalidade:** planeamento | explicação de conceito | depuração de erro | revisão de código | documentação | testes
- **O que foi pedido:** descrição curta do pedido.
- **O que foi aproveitado:** o que entrou no projeto e de que forma (ideia, explicação, correção escrita por nós).
- **O que não foi aproveitado:** sugestões rejeitadas e porquê (se houver).
- **Onde:** ficheiros, pull request ou issue afetados.
- **Código gerado pela IA:** não | em parte | sim, e em que ficheiros.
```

Não usamos utilizações triviais (por exemplo, corrigir um erro ortográfico) como entradas próprias.

## Registo

### 2026-12-21 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** planeamento.
- **O que foi pedido:** analisar o enunciado do Projeto Aplicado e os trabalhos práticos do semestre e propor um tema que cumpra todos os requisitos com justificação funcional.
- **O que foi aproveitado:** o tema ReservaLab (reservas de salas e equipamentos com aprovação), a comparação com três alternativas e a justificação para usar WebSockets e webhooks.
- **Onde:** [`PLANO.md`](PLANO.md), secção “Porquê este tema”.
- **Código gerado pela IA:** não.

### 2026-12-21 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** planeamento.
- **O que foi pedido:** proposta de desenho da solução: problema, tipos de utilizador, funcionalidades, regras de negócio, arquitetura, tecnologias, modelo de dados, endpoints REST, mensagens WebSocket, eventos de webhook, medidas de segurança, páginas da interface, aspeto gráfico e tipos de teste.
- **O que foi aproveitado:** a proposta foi aceite como ponto de partida e está descrita no README. O modelo de dados e os endpoints são revistos pelos dois antes de serem implementados; o esquema Prisma e todo o código são escritos por nós.
- **Onde:** [`README.md`](../README.md).
- **Código gerado pela IA:** não. O modelo de dados e os endpoints foram descritos em tabelas, sem código.

### 2026-12-21 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** planeamento.
- **O que foi pedido:** divisão do trabalho entre os dois membros e plano de trabalho diário até à entrega a 30 de dezembro de 2026, com os cortes de âmbito necessários.
- **O que foi aproveitado:** a divisão por funcionalidades completas, o plano dia a dia, a lista de cortes e a lista de casos de teste T01 a T26.
- **Onde:** [`PLANO.md`](PLANO.md), secções “Divisão de trabalho”, “Plano dia a dia” e “Casos de teste obrigatórios”.
- **Código gerado pela IA:** não.

### 2026-12-21 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** explicação de conceito.
- **O que foi pedido:** se o projeto usa Docker e como dois membros trabalham com a mesma base de dados.
- **O que foi aproveitado:** a decisão de usar Docker só para o PostgreSQL e as regras de trabalho em equipa (cada um com o seu contentor, migrações Prisma partilhadas pelo Git, seed para os dados de demonstração).
- **Onde:** [`PLANO.md`](PLANO.md), secção “Docker e trabalho em equipa”.
- **Código gerado pela IA:** não.

### 2026-12-21 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** documentação.
- **O que foi pedido:** organizar a documentação do repositório: README com as secções pedidas na secção 6 do enunciado, plano de trabalho separado e este registo.
- **O que foi aproveitado:** a estrutura e o texto inicial do README, de `docs/PLANO.md` e deste ficheiro. As secções marcadas “A completar” no README são preenchidas por nós à medida que o projeto avança.
- **Onde:** [`README.md`](../README.md), [`PLANO.md`](PLANO.md), `docs/IA.md`.
- **Código gerado pela IA:** não.

### 2026-12-21 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** documentação.
- **O que foi pedido:** pré-preencher `docs/DECISOES.md` com as decisões técnicas tomadas no planeamento.
- **O que foi aproveitado:** as entradas D01 a D17, com contexto, alternativas e consequências. Ficam com o estado “Proposta” até serem revistas e aceites pelos dois membros.
- **Onde:** [`DECISOES.md`](DECISOES.md).
- **Código gerado pela IA:** não.

### 2026-12-21 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** planeamento (desenho da interface).
- **O que foi pedido:** protótipos dos ecrãs para orientar a construção da interface.
- **O que foi aproveitado:** protótipos navegáveis de 10 ecrãs (catálogo, grelha, nova reserva, pedido enviado, entrar e registo, as minhas reservas, grelha no telemóvel, pedidos pendentes, gestão de recursos, estados e componentes), usados como referência visual.
- **Onde:** imagens em `docs/esbocos/`.
- **Código gerado pela IA:** nenhum entra no projeto. Os protótipos foram feitos pela IA numa ferramenta de design; os componentes React e o CSS são escritos por nós.

### 2026-12-22 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** depuração de erro e explicação de conceito (Git e GitHub).
- **O que foi pedido:** ajuda com erros do Git (históricos separados entre `main` e `master`, pasta `Docs` que devia ser `docs`, comando `git` a falhar dentro de `backend/`) e explicação de ramos, pull requests, proteção do `main` e GitHub Projects.
- **O que foi aproveitado:** as explicações e os comandos indicados para corrigir cada erro, executados por mim, e a organização do trabalho em ramos por tarefa.
- **Onde:** repositório, regras do ramo `main` e quadro ReservaLab.
- **Código gerado pela IA:** não. Indicou comandos de Git.

### 2026-12-22 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** revisão de código e depuração de erro (Docker Compose).
- **O que foi pedido:** rever o `docker-compose.yml` escrito por mim e perceber porque é que o Prisma não chegava à base de dados (erro P1001).
- **O que foi aproveitado:** a correção da sintaxe das variáveis, a passagem dos valores fixos para o `.env` e o uso de `127.0.0.1` em vez de `localhost`.
- **O que não foi aproveitado:** a primeira explicação para o erro P1001 (contentor parado) estava errada; o contentor estava a correr.
- **Onde:** [`docker-compose.yml`](../docker-compose.yml), `.env.example`, `backend/.env.example`; pull request #8.
- **Código gerado pela IA:** não.

### 2026-12-22 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** explicação de conceito e revisão de código (Prisma).
- **O que foi pedido:** que versão do Prisma usar, como o configurar, e rever o esquema das cinco entidades e o SQL das migrações.
- **O que foi aproveitado:** a escolha da versão 6; correções apontadas pela IA e escritas por mim (campos opcionais, nomes, relações em falta); as sugestões de usar `Restrict` nas reservas e `Cascade` nas entregas de webhooks, o índice para as sobreposições e limites de tamanho nos textos.
- **O que não foi aproveitado:** a sugestão de deixar os modelos dos webhooks para o Guilherme, porque o plano atribui o esquema ao Rodrigo.
- **Onde:** [`schema.prisma`](../backend/prisma/schema.prisma) e migrações `inicial` e `webhooks`; pull request #8.
- **Código gerado pela IA:** não. O SQL das migrações é gerado pelo Prisma a partir do esquema.

### 2026-12-22 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** documentação.
- **O que foi pedido:** atualizar o plano (meta de entrega a 29 de dezembro, cortes e variável da porta) e rever a descrição do pull request da base de dados.
- **O que foi aproveitado:** o texto atualizado do plano e a versão final da descrição, redigida pela IA a partir do meu rascunho.
- **Onde:** [`PLANO.md`](PLANO.md) e pull request #8.
- **Código gerado pela IA:** não.

### 2026-12-22 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** explicação de conceito (base de dados de testes).
- **O que foi pedido:** como criar uma base separada para os testes automáticos.
- **O que foi aproveitado:** a explicação de que o PostgreSQL só corre os scripts de inicialização com o volume vazio, e um exemplo da sintaxe com outro nome de base.
- **Onde:** [`criar-base-testes.sql`](../docker/initdb/criar-base-testes.sql), [`docker-compose.yml`](../docker-compose.yml) e `.nvmrc`.
- **Código gerado pela IA:** o script tem uma única instrução, igual à do exemplo com o nome mudado. O comando que criou o `.nvmrc` foi indicado pela IA.

### 2026-12-23 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** explicação de conceito e revisão de código (seed).
- **O que foi pedido:** como estruturar o `seed.js` e rever o que fui escrevendo.
- **O que foi aproveitado:** um exemplo de estrutura com outro tema (biblioteca), que segui; a ordem de apagar os dados por causa do `Restrict`; a lista dos 8 recursos; as correções apontadas na revisão (nomes dos modelos, `process.exitCode`, `requerAprovacao`).
- **Onde:** [`seed.js`](../backend/prisma/seed.js), `backend/package.json` e `backend/prisma.config.ts`; ramo `feat/seed`.
- **Código gerado pela IA:** o `seed.js` foi escrito por mim a partir do exemplo. As duas linhas de configuração que ligam o comando `seed` foram indicadas pela IA.

### 2026-12-23 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** documentação.
- **O que foi pedido:** redigir as entradas de 22 e 23 de dezembro deste registo, a partir das conversas desses dias.
- **O que foi aproveitado:** o texto das entradas, revisto por mim.
- **Onde:** `docs/IA.md`.
- **Código gerado pela IA:** não.

### 2026-12-23 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** explicação de conceito, revisão de código e documentação (reservas do seed).
- **O que foi pedido:** como criar as reservas de demonstração com datas relativas a hoje e rever o que escrevi.
- **O que foi aproveitado:** a tabela das 15 reservas, as instruções de `Date` usadas na função `dataRelativa`, as correções apontadas (datas de decisão e cancelamento no futuro) e a descrição do pull request #17, redigida pela IA.
- **Onde:** [`seed.js`](../backend/prisma/seed.js); pull request #17.
- **Código gerado pela IA:** não. O ficheiro foi escrito por mim a partir dessas indicações.

### 2026-12-23 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** explicação de conceito, revisão de código e documentação (base da API).
- **O que foi pedido:** como organizar o esqueleto do Express e a configuração do JWT, e rever o que escrevi.
- **O que foi aproveitado:** a lista de ficheiros, a ordem dos middlewares, os tipos de erro a distinguir, um exemplo de classe de erro com outro tema, o comando `dev`, a verificação do segredo JWT e a descrição do pull request #23, redigida pela IA.
- **O que não foi aproveitado:** o primeiro valor de exemplo para o `JWT_SEGREDO`, que passava na própria verificação e foi corrigido.
- **Onde:** `backend/src/`, `backend/.env.example`; pull request #23.
- **Código gerado pela IA:** não. O código foi escrito por mim a partir dessas indicações.

### 2026-12-24 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** geração de código, testes e documentação (registo, login e sessão).
- **O que foi pedido:** rever e testar a minha primeira versão da autenticação, aplicar as correções e escrever os testes automáticos.
- **O que foi aproveitado:** a versão corrigida (erro 500 quando a base de dados falha, limite de 72 bytes na palavra-passe, mensagens em português, limite global de pedidos, registo dos logins falhados, separação em `dto`, `validacao` e `limites`) e os testes T01 a T07 e T10. As entradas de 23 e 24 de dezembro deste registo também foram redigidas pela IA.
- **Onde:** `backend/src/`, `backend/testes/`, `backend/package.json`.
- **Código gerado pela IA:** sim, a partir da minha primeira versão. Os testes foram gerados na totalidade.

### 2026-12-24 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** depuração de erro (testes).
- **O que foi pedido:** perceber porque é que os testes falhavam no meu computador com `ECONNRESET`.
- **O que foi aproveitado:** o diagnóstico de que o AdGuard filtrava as ligações locais. Com a opção "Filter localhost" desligada, os 11 testes passaram.
- **O que não foi aproveitado:** a primeira explicação (o `supertest` abrir um servidor por pedido) estava errada. A alteração ficou, por deixar os testes mais simples.
- **Onde:** `backend/testes/base.js`.
- **Código gerado pela IA:** sim, em `backend/testes/base.js`.

### 2026-12-24 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** geração de código e testes (reservas).
- **O que foi pedido:** escrever criar, listar, ver e cancelar reservas e a ocupação pública, segundo as regras R1 a R7, R10 e R11 do README, com testes.
- **O que foi aproveitado:** o código e os testes T09, T11 a T18 e T20. A espera entre repetições da transação foi acrescentada depois de um teste com 10 pedidos em simultâneo.
- **Onde:** `backend/src/` (`servicos/reservas.js`, `utils/datas.js`, `validacao/reservas.js`, `dto/reserva.js`, `rotas/reservas.js`, `rotas/ocupacao.js`) e `backend/testes/`.
- **Código gerado pela IA:** sim, na totalidade.

### 2026-12-24 — Guilherme Caçador — Grok Bot

- **Finalidade:** parte do código
- **O que foi pedido:** Criação de uma parte do ficheiro
- **O que foi aproveitado:** O ficheiro em si, porque foi editado de forma humana.
- **Onde:** `tema.css` no frontend.
- **Código gerado pela IA:** Parte, o resto foi criado de forma humana.

### 2026-12-24 — Guilherme Caçador — Grok Bot e Google

- **Finalidade:** parte do código
- **O que foi pedido:** Melhoria dos códigos
- **O que foi aproveitado:** Parte das soluções geradas.
- **Onde:** Ficheiros no frontend.
- **Código gerado pela IA:** Parte, o resto foi criado de forma humana e reutilizado do trabalho anterior.

### 2026-12-25 — Guilherme Caçador — Grok Bot e Google

- **Finalidade:** criação e correção do código
- **O que foi pedido:** Melhoria dos códigos e ajuda (último apenas ao Google)
- **O que foi aproveitado:** Parte das soluções geradas.
- **Onde:** Ficheiros no frontend.
- **Código gerado pela IA:** Parte, o resto foi criado de forma humana e reutilizado do trabalho anterior.

### 2026-12-25 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** geração de código, testes e documentação (utilizadores e cliente).
- **O que foi pedido:** escrever a gestão de utilizadores e o cliente de linha de comandos, segundo o README, e resolver os conflitos ao juntar as reservas ao `main`.
- **O que foi aproveitado:** `GET /utilizadores` e `PATCH /utilizadores/:id/papel`, o cliente completo com o seu README, os testes T08 (parte dos utilizadores) e T26.
- **Onde:** `backend/src/` (`servicos/utilizadores.js`, `rotas/utilizadores.js`, `validacao/utilizadores.js`, `validacao/comum.js`), `backend/testes/utilizadores.test.js` e a pasta `cliente/`.
- **Código gerado pela IA:** sim, na totalidade.

### 2026-12-25 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** geração de código e testes manuais no browser (páginas das reservas).
- **O que foi pedido:** escrever a sessão no frontend e as páginas Entrar, Registo, recurso com a grelha semanal, nova reserva e As minhas reservas, segundo o README e os esboços, com os componentes base já feitos pelo Guilherme.
- **O que foi aproveitado:** todas as páginas pedidas, a proteção das rotas e as ligações da barra do topo conforme a sessão.
- **Onde:** `frontend/src/` (`contexto/`, `utils/datas.js`, `servicos/pedidos.js`, `RotaProtegida`, `GrelhaSemanal`, `FormularioReserva`, `ListaReservas`, `BarraTopo`, `App.jsx`, as quatro páginas e os estilos `formulario.css`, `grelha.css` e `reservas.css`).
- **Código gerado pela IA:** sim, na totalidade, exceto o que já existia em `App.jsx`, `BarraTopo.jsx` e `barratopo.css`.

### 2026-12-25 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** documentação da API (OpenAPI).
- **O que foi pedido:** escrever o contrato OpenAPI das minhas rotas.
- **O que foi aproveitado:** o documento com as rotas de autenticação, ocupação, reservas e utilizadores. Foi comparado com as respostas reais da API, e as 41 respostas documentadas coincidem.
- **Onde:** `docs/openapi.yaml`.
- **Código gerado pela IA:** sim, na totalidade.

### 2026-12-25 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** geração de código (página de utilizadores).
- **O que foi pedido:** recuperar uma das páginas cortadas do plano, porque houve tempo.
- **O que foi aproveitado:** a página `/admin/utilizadores`, onde o técnico vê as contas e muda o papel.
- **Onde:** `frontend/src/` (`paginas/Utilizadores.jsx`, `estilos/utilizadores.css`, `servicos/pedidos.js`, `App.jsx`, `BarraTopo.jsx`), `README.md`, `docs/PLANO.md` e `docs/DECISOES.md`.
- **Código gerado pela IA:** sim, na totalidade.

### 2026-12-25 — Guilherme Caçador — Grok Bot e Google

- **Finalidade:** criação e correção do código
- **O que foi pedido:**  Revisão do código do CRUD de recursos (Zod, Prisma, Express e testes com node:test/supertest), diagnóstico de erros, resolução de conflitos Git e pesquisas de sintaxe na IA do Google.
- **O que foi aproveitado:** Parte das soluções geradas.
- **Onde:** backend/src/validacao/recursos.js, backend/src/servicos/recursos.js, backend/src/rotas/recursos.js, backend/src/app.js, backend/testes/recursos.test.js e os ajustes do PR #26 no frontend.
- **Código gerado pela IA:** pequenos trechos sugeridos pela IA do Google (adaptados, sem usar tudo), uma vez que o Grok Bot apenas reviu.

### 2026-12-26 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** geração de código e testes (aprovação e eventos) e revisão do plano.
- **O que foi pedido:** rever a divisão do trabalho para acabar mais cedo e escrever aprovar e rejeitar reservas (R8) com os eventos internos.
- **O que foi aproveitado:** as duas rotas, o emissor de eventos, os testes T08 (parte das reservas), T22 e T23, e a nova divisão no plano.
- **Onde:** `backend/src/eventos/emissor.js`, `backend/src/servicos/reservas.js`, `backend/src/rotas/reservas.js`, `backend/src/validacao/reservas.js`, `backend/src/dto/reserva.js`, `backend/testes/aprovacao.test.js`, `docs/openapi.yaml`, `docs/PLANO.md` e `README.md`.
- **Código gerado pela IA:** sim, na totalidade.

### 2026-12-26 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** geração de código e testes (WebSockets).
- **O que foi pedido:** escrever o servidor WebSocket descrito no README, com os testes T24.
- **O que foi aproveitado:** o servidor, a validação das mensagens e os testes. Foi confirmado também com o comando `ouvir` do cliente.
- **Onde:** `backend/src/ws/servidor.js`, `backend/src/validacao/mensagens.js`, `backend/src/servidor.js`, `backend/src/servicos/autenticacao.js`, `backend/src/middlewares/autenticacao.js`, `backend/testes/base.js`, `backend/testes/websocket.test.js`, `README.md`, `docs/PLANO.md` e `docs/DECISOES.md`.
- **Código gerado pela IA:** sim, na totalidade.

### 2026-12-26 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** geração de código e testes no browser (grelha ao vivo).
- **O que foi pedido:** ligar o site aos WebSockets: grelha ao vivo e aviso quando o técnico decide uma reserva.
- **O que foi aproveitado:** o hook, o aviso e as ligações nas páginas. Foi provado com dois browsers abertos e com a API a ir abaixo e a voltar.
- **Onde:** `frontend/src/` (`hooks/useWebSocket.js`, `componentes/AvisoDecisao.jsx`, `estilos/avisodecisao.css`, `estilos/grelha.css`, `paginas/Recurso.jsx`, `paginas/AsMinhasReservas.jsx`, `App.jsx`) e `frontend/.env.example`.
- **Código gerado pela IA:** sim, na totalidade, exceto o que já existia.

### 2026-12-26 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** documentação.
- **O que foi pedido:** escrever as secções do README da parte do Rodrigo e acertar o que já não correspondia ao código.
- **O que foi aproveitado:** instalação, credenciais, modelo de dados, segurança, variáveis de ambiente, cliente e limitações. A instalação foi seguida passo a passo numa cópia limpa (com o PostgreSQL sem Docker).
- **Onde:** `README.md` e `docs/DECISOES.md` (D03, D06 e D12).
- **Código gerado pela IA:** não se aplica.

### 2026-12-26 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** geração de código, testes e documentação (webhooks).
- **O que foi pedido:** o Rodrigo ficou com os webhooks e pediu para os escrever como estão descritos no README, com o recetor e o teste T25.
- **O que foi aproveitado:** as subscrições, o envio assinado com novas tentativas, o recetor, os testes, o OpenAPI e o AsyncAPI. O README falava em três esperas (1 s, 5 s e 25 s), mas entre três tentativas só há duas: ficaram 1 s e 5 s.
- **Onde:** `backend/src/` (`webhooks/envio.js`, `servicos/webhooks.js`, `servicos/recursos.js`, `rotas/webhooks.js`, `validacao/webhooks.js`, `dto/webhook.js`, `eventos/emissor.js`, `app.js`, `servidor.js`), `backend/testes/webhooks.test.js`, `backend/testes/ambiente.js`, `ferramentas/recetor-webhook/recetor.js`, `docs/openapi.yaml`, `docs/asyncapi.yaml`, `docs/PLANO.md`, `docs/DECISOES.md` e `README.md`.
- **Código gerado pela IA:** sim, na totalidade.

### 2026-12-26 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** documentação.
- **O que foi pedido:** escrever o documento AsyncAPI das mensagens WebSocket e corrigir a instalação do README.
- **O que foi aproveitado:** o documento, comparado com as mensagens que a API troca nos testes T24. O Rodrigo seguiu a instalação num clone limpo, com Docker, e assim se descobriu que faltava o `npx prisma generate`.
- **Onde:** `docs/asyncapi.yaml` e `README.md`.
- **Código gerado pela IA:** sim, o documento AsyncAPI na totalidade.

### 2026-12-27 — Guilherme Caçador — Grok Bot

- **Finalidade:** revisão do código
- **O que foi pedido:**  Revisão do código da página pedidos pendentes.
- **O que foi aproveitado:** Parte das revisões.
- **Onde:** frontend/src/paginas/PedidosPendentes.
- **Código gerado pela IA:** nenhum, apenas revisões.

### 2026-12-27 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** revisão e correção de código.
- **O que foi pedido:** o Rodrigo pediu para procurar erros e inconsistências no código gerado, e para o simplificar. Decidiu também que não se pode aprovar um pedido cuja hora já passou, e que esse pedido deve ser rejeitado sozinho (R12).
- **O que foi aproveitado:** a regra R12, com teste. A página do recurso passou a fazer metade dos pedidos à API e a não perder o formulário quando uma atualização falha. Um `recursoId` grande demais devolve 400 em vez de 500, o recetor de webhooks já não se desliga quando uma ligação cai, e a página Pedidos pendentes, do Guilherme, volta à página anterior quando se decide o último pedido de uma página.
- **Onde:** `backend/src/` (`servicos/reservas.js`, `servicos/webhooks.js`, `servidor.js`, `middlewares/validacao.js`, `validacao/`), `backend/testes/aprovacao.test.js`, `ferramentas/recetor-webhook/recetor.js`, `frontend/src/hooks/useWebSocket.js`, `frontend/src/paginas/Recurso.jsx`, `frontend/src/paginas/PedidosPendentes.jsx`, `docs/openapi.yaml` e `README.md`.
- **Código gerado pela IA:** sim, na totalidade. Na página do Guilherme, só a função `atualizarLista`.

### 2026-12-27 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** testes da interface e evidências.
- **O que foi pedido:** fazer a lista de testes da interface e as capturas de ecrã.
- **O que foi aproveitado:** a lista de 21 verificações, as capturas e as saídas do recetor e do cliente. Foram obtidas no ambiente da IA, com o código do projeto e os dados de demonstração. De 28 a 30 de dezembro, o Rodrigo repetiu os testes à mão e substituiu as capturas, exceto a 09; a IA ligou-as ao documento e cortou a barra do browser na 04.
- **Onde:** `docs/testes-interface.md`, `docs/evidencias/` e `README.md`.
- **Código gerado pela IA:** sim, a lista na totalidade. O guião que executou os passos não faz parte do projeto.

### 2026-12-28 — Guilherme Caçador — Grok Bot

- **Finalidade:** criação de testes
- **O que foi pedido:**  Ajuda nos testes, a maioria deles foi feito de forma humana.
- **O que foi aproveitado:** Parte dos testes.
- **Onde:** postman/ReservaLab.postman_collection.json
- **Código gerado pela IA:** apenas pequenas linhas de sintaxe dos scripts Post-response (pm.test e pm.collectionVariables.set).

### 2026-12-28 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** revisão e correção de testes (coleção Postman).
- **O que foi pedido:** rever a coleção Postman feita pelo Guilherme.
- **O que foi aproveitado:** a correção do ficheiro, que tinha JSON inválido e não tinha o corpo do pedido "Conflito de reserva".
- **Onde:** `postman/ReservaLab.postman_collection.json`.
- **Código gerado pela IA:** sim, as correções ao ficheiro.

### 2026-12-29 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** documentação (vídeo de demonstração).
- **O que foi pedido:** rever o guião do vídeo escrito pelo Rodrigo e preparar um documento com as falas do Guilherme.
- **O que foi aproveitado:** a revisão do guião e o documento com as falas.
- **Onde:** documentos do vídeo, que não fazem parte do repositório.
- **Código gerado pela IA:** não.

### 2026-12-30 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** revisão e correção de código, testes e documentação.
- **O que foi pedido:** uma revisão do projeto com vários agentes de IA (quatro, um por área, e um revisor), com autorização para corrigir erros, sem publicar nada no GitHub.
- **O que foi aproveitado:** correções propostas pela IA, para o Rodrigo rever antes de publicar.
- **Onde:** `backend/src/` (`middlewares/erros.js`, `middlewares/limites.js`, `middlewares/validacao.js`, `rotas/saude.js`, `servicos/recursos.js`, `servicos/reservas.js`, `validacao/comum.js`, `validacao/recursos.js`), `backend/testes/` (`aprovacao.test.js`, `recursos.test.js`, `reservas.test.js`), `frontend/index.html`, `frontend/src/estilos/` (`etiquetaestado.css`, `modal.css`), `frontend/src/paginas/` (`GestaoRecurso.jsx`, `Index.jsx`, `PedidosPendentes.jsx`, `Recurso.jsx`), `cliente/` (`README.md`, `src/comandos.js`, `testes/cliente.test.js`), `docs/openapi.yaml`, `docs/asyncapi.yaml`, `postman/ReservaLab.postman_collection.json`, `README.md`, `docs/DECISOES.md`, `docs/IA.md`, `docs/PLANO.md` e `docs/testes-interface.md`.
- **Código gerado pela IA:** sim, nas correções propostas.

### 2026-12-30 — Rodrigo Silva — Claude (Anthropic)

- **Finalidade:** vídeo de demonstração.
- **O que foi pedido:** montar o vídeo a partir dos áudios gravados pelo Rodrigo e pelo Guilherme.
- **O que foi aproveitado:** o vídeo montado pela IA, com gravações do ecrã da aplicação feitas por código. Os áudios foram cortados, limpos e juntos, e algumas palavras mal ditas foram trocadas por outras gravações da mesma pessoa, sem gerar vozes.
- **Onde:** vídeo da demonstração, que não faz parte do repositório.
- **Código gerado pela IA:** sim, o que grava o ecrã e monta o vídeo; não faz parte do repositório.

## Resumo para a declaração do README

| Ferramenta | Quem | Finalidades | Contributos relevantes |
| --- | --- | --- | --- |
| Claude (Anthropic) | Rodrigo Silva | Planeamento, explicação de conceitos, depuração de erros, revisão, documentação, geração de código e de testes, vídeo de demonstração | Tema, desenho da solução, protótipos dos ecrãs, divisão do trabalho, plano diário, organização do Docker em equipa, estrutura da documentação, registo inicial e propostas de decisões técnicas. Revisão do Docker Compose, do esquema Prisma e da primeira versão da autenticação, escritos pelo Rodrigo, e do seed, escrito por ele com exemplos e listas dados pela IA. Deu exemplos de sintaxe e indicou algumas linhas de configuração. A partir de 24 de dezembro gerou código: correções da autenticação, reservas, aprovação, eventos internos, WebSockets, webhooks, o recetor de webhooks, gestão de utilizadores, cliente de linha de comandos, páginas de sessão, de reservas e de utilizadores, o OpenAPI dessas rotas, o AsyncAPI e os respetivos testes. Fez revisões e correções do código (incluindo a regra R12 e uma função na página Pedidos pendentes), os testes da interface com as capturas, a revisão da coleção Postman e do guião do vídeo, a montagem do vídeo de demonstração e, a 30 de dezembro, uma revisão com vários agentes de IA |
| Grok Bot | Guilherme Caçador | Suporte | Ajuda no código e no desenvolvimento do frontend (incluindo tema.css), backend e testes do Postman. |
| Google (baseado no Gemini) | Guilherme Caçador | Suporte | Ajuda no desenvolvimento do tema.css e de ficheiros do frontend, pesquisas de sintaxe e pequenos trechos no código dos recursos. |
