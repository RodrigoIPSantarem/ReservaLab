# ReservaLab

Sistema de reservas de salas e equipamentos da escola, com aprovação de pedidos, grelha de ocupação em tempo real (WebSockets) e notificação de sistemas externos (webhooks).

Projeto Aplicado de LEI022 — Laboratório de Desenvolvimento de Software · Licenciatura em Engenharia Informática · Escola Superior de Gestão e Tecnologia de Santarém · 2026/27

Link para o vídeo: [https://youtu.be/N-srq3YUneQ](https://youtu.be/N-srq3YUneQ)

> **Entrega:** 30 de dezembro de 2026. A organização do trabalho está em [`docs/PLANO.md`](docs/PLANO.md).

## Membros do grupo

| Nome | Número | Áreas principais |
| --- | --- | --- |
| Rodrigo Silva | 240000762 | Base de dados, autenticação e segurança, reservas, grelha, utilizadores, WebSockets, webhooks, cliente de linha de comandos |
| Guilherme Caçador | 240000675 | Base do frontend, catálogo, gestão de recursos, pedidos pendentes, coleção Postman |

O enunciado prevê grupos de 3 estudantes; a realização por 2 foi autorizada pelo docente Filipe Madeira por email, a 21 de dezembro de 2026.

## Índice

1. [Problema, utilizadores e funcionalidades](#problema-utilizadores-e-funcionalidades)
2. [Regras de negócio](#regras-de-negócio)
3. [Arquitetura e tecnologias](#arquitetura-e-tecnologias)
4. [Instalação, configuração e execução](#instalação-configuração-e-execução)
5. [Credenciais de demonstração](#credenciais-de-demonstração)
6. [Modelo de dados](#modelo-de-dados-prisma)
7. [API REST](#api-rest-endpoints-e-erros)
8. [WebSockets e webhooks](#websockets-e-webhooks-técnicas-alternativas)
9. [Programa cliente independente](#programa-cliente-independente)
10. [Autenticação, autorização e segurança](#autenticação-autorização-e-segurança)
11. [Interface](#interface-páginas-componentes-e-aspeto-gráfico)
12. [Testes](#testes)
13. [Estrutura do repositório](#estrutura-do-repositório)
14. [Limitações conhecidas](#limitações-conhecidas)
15. [Distribuição do trabalho](#distribuição-do-trabalho)
16. [Declaração de utilização de ferramentas de IA](#declaração-de-utilização-de-ferramentas-de-ia)

## Problema, utilizadores e funcionalidades

**Problema (cenário simulado):** imaginámos uma escola onde reservar uma sala de estudo, um laboratório fora de horas ou um equipamento (portátil, kit Arduino, câmara, projetor) se faz por email ou papel. Há reservas em duplicado, ninguém sabe o que está livre e o técnico perde tempo a confirmar pedidos. O ReservaLab centraliza o catálogo, mostra a disponibilidade em tempo real, impede conflitos de horário e organiza a aprovação.

### Tipos de utilizador

| Papel | Quem é | O que pode fazer |
| --- | --- | --- |
| Visitante (sem sessão) | Qualquer pessoa | Ver catálogo de recursos e a grelha de ocupação (sem nomes de quem reservou); registar-se |
| ESTUDANTE | Aluno registado | Criar reservas (ficam PENDENTE nos recursos que exigem aprovação), ver e cancelar as suas |
| DOCENTE | Professor | Criar reservas aprovadas automaticamente, limites maiores, ver e cancelar as suas |
| ADMIN | Técnico dos serviços | Gerir recursos, aprovar/rejeitar pedidos, ver todas as reservas, mudar papéis de utilizadores, gerir webhooks |

O papel DOCENTE só é atribuído por um ADMIN; o registo público cria sempre ESTUDANTE.

### Funcionalidades principais (demonstráveis de ponta a ponta)

1. Registo, login e logout.
2. Catálogo de recursos com pesquisa e filtro por tipo (SALA, EQUIPAMENTO), com paginação.
3. Grelha semanal de disponibilidade de um recurso, atualizada ao vivo.
4. Criar reserva a partir da grelha, com validação no formulário e no servidor.
5. “As minhas reservas” com estado e opção de cancelar.
6. Painel do técnico: pedidos pendentes, aprovar ou rejeitar com motivo.
7. Gestão de recursos pelo técnico (criar, editar, desativar).
8. Notificação imediata ao estudante quando o pedido é aprovado ou rejeitado.
9. Subscrição de webhooks por sistemas externos.
10. Cliente de linha de comandos independente que consulta e reserva.

Fora do âmbito: reservas recorrentes, envio real de email, pagamentos.

## Regras de negócio

Todas as regras são verificadas no backend (camada de serviço), nunca só no frontend. Cada regra tem um código de erro próprio.

Uma reserva só ocupa o recurso quando está PENDENTE ou APROVADA.

```mermaid
stateDiagram-v2
    [*] --> PENDENTE: estudante + recurso com aprovação
    [*] --> APROVADA: outros casos
    PENDENTE --> APROVADA: admin aprova
    PENDENTE --> REJEITADA: admin rejeita ou a hora passa (R12)
    PENDENTE --> CANCELADA: dono ou admin
    APROVADA --> CANCELADA: dono ou admin
    REJEITADA --> [*]
    CANCELADA --> [*]
```

REJEITADA e CANCELADA são estados finais. Nenhuma reserva é apagada: muda de estado, o que mantém o histórico.

| Código | Regra | Erro devolvido |
| --- | --- | --- |
| R1 | Intervalo válido: fim depois do início; duração entre 30 min e 4 h; blocos de 30 min; início no futuro e até 30 dias de antecedência; dentro do horário 08:00–23:00 | 400 VALIDACAO |
| R2 | Sem sobreposição: não pode existir outra reserva PENDENTE ou APROVADA do mesmo recurso com `novo.inicio < existente.fim` e `novo.fim > existente.inicio`. Verificado dentro de uma transação | 409 CONFLITO\_HORARIO |
| R3 | Estudante: no máximo 2 reservas ativas (PENDENTE ou APROVADA) no futuro. Docente: 10 | 422 LIMITE\_RESERVAS |
| R4 | Número de pessoas não pode exceder a capacidade da sala | 422 CAPACIDADE\_EXCEDIDA |
| R5 | Recurso desativado não aceita novas reservas | 422 RECURSO\_INATIVO |
| R6 | Estado inicial: estudante num recurso com `requerAprovacao` fica PENDENTE; nos restantes casos fica APROVADA | — |
| R7 | Cancelar: só o dono e só até 1 h antes do início; o ADMIN pode sempre. Só PENDENTE ou APROVADA podem ser canceladas | 404 / 422 PRAZO\_CANCELAMENTO / 422 ESTADO\_INVALIDO |
| R8 | Aprovar/rejeitar: só ADMIN e só reservas PENDENTE; ao aprovar volta a verificar R2, e a hora do pedido não pode ter passado; rejeitar exige motivo (5 a 300 caracteres) | 400 / 403 / 409 / 422 ESTADO\_INVALIDO / 422 PRAZO\_APROVACAO |
| R9 | Só se pode apagar um recurso sem nenhuma reserva associada (mesmo passada ou cancelada); os outros podem ser desativados | 409 RECURSO\_COM\_RESERVAS |
| R10 | Na grelha pública só se mostra ocupado/livre; nome de quem reservou só para o dono e o ADMIN | (filtro de DTO) |
| R11 | Ver o detalhe de uma reserva alheia devolve 404 (não 403), para não revelar que existe | 404 NAO\_ENCONTRADO |
| R12 | Um pedido PENDENTE cuja hora passou é rejeitado automaticamente, no máximo um minuto depois, e o dono é avisado | (automático) |

## Arquitetura e tecnologias

A solução tem quatro processos independentes: frontend React, API Node/Express (REST + WebSockets no mesmo servidor), PostgreSQL e o cliente de linha de comandos. O frontend e o cliente só falam com a API; nenhum toca na base de dados.

Browser e cliente só chegam aos dados através da API.

```mermaid
flowchart TB
    B["Browser<br/>React + Vite · porta 5173"]
    C["Cliente reservalab<br/>linha de comandos (Node.js)"]
    X["Sistemas externos<br/>recetor de webhooks · porta 4000"]
    subgraph API["API Express · porta 3000"]
        R["Rotas REST /api/v1<br/>auth, papel, Zod, limites"]
        W["Servidor WebSocket /ws<br/>salas por recurso"]
        S["Serviços<br/>regras R1 a R12, transações"]
        E["Eventos internos<br/>emitidos após o commit"]
        H["Envio de webhooks<br/>HMAC · 3 tentativas"]
    end
    D[("PostgreSQL 16<br/>Docker · porta 5432")]
    B -->|REST| R
    C -->|REST| R
    B <-->|WebSocket| W
    C <-->|WebSocket| W
    R --> S
    S --> E
    E --> W
    E --> H
    H -->|POST assinado| X
    S -->|Prisma ORM| D
```

Os serviços são o único sítio com regras de negócio; WebSockets e webhooks limitam-se a reagir aos eventos que eles emitem.

### Camadas do backend

Cada pedido passa sempre pelas mesmas camadas:

1. **Rota** (`rotas/`): define método e caminho, aplica os middlewares e chama o serviço. Não tem regras de negócio.
2. **Middlewares** (`middlewares/`): rate limiting, autenticação, verificação de papel, validação do corpo e dos parâmetros.
3. **Serviço** (`servicos/`): aplica as regras R1 a R12, abre transações e fala com o Prisma. É a única camada que conhece o modelo de dados.
4. **Prisma + PostgreSQL**: persistência.
5. **Eventos** (`eventos/`): depois de uma alteração confirmada, o serviço emite um evento interno (por exemplo `reserva.aprovada`). O módulo de WebSockets e o módulo de webhooks escutam esses eventos. Assim o serviço de reservas não sabe que existem WebSockets nem webhooks, e cada técnica pode ser testada isoladamente.
6. **Tratamento de erros** (`middlewares/erros`): um único sítio converte erros em respostas JSON com o formato comum, sem stack trace.

É uma estrutura simples (rotas + serviços), sem controladores nem repositórios extra, para que o código se mantenha fácil de seguir.

### Tecnologias

| Componente | Tecnologia | Porquê |
| --- | --- | --- |
| Runtime | Node.js 24 LTS | Versão indicada em `.nvmrc` |
| API | Express 5 | Trata erros de funções `async` sem código extra |
| ORM e base de dados | Prisma + PostgreSQL 16 (em Docker Compose) | Migrações versionadas no Git; a base de dados arranca com um só comando |
| Validação | Zod | O mesmo esquema valida e limpa os campos; erros com o caminho do campo |
| Autenticação | JWT (`jsonwebtoken`) + `bcrypt` | Serve igual para o frontend e para o cliente de linha de comandos |
| Proteções HTTP | `helmet`, `express-rate-limit`, `cors` | Medidas da aula de segurança aplicacional |
| WebSockets | biblioteca `ws` | Protocolo WebSocket puro, por isso o browser e o Node ligam-se com o `WebSocket` que já trazem, sem biblioteca |
| Webhooks | `fetch` nativo + `node:crypto` (HMAC-SHA256) | Sem dependências extra |
| Documentação da API | OpenAPI 3.0 (`docs/openapi.yaml`) + `swagger-ui-express` em `/api/docs`; AsyncAPI para eventos | Matéria das aulas 3 e 5 |
| Frontend | React + Vite + React Router; CSS com variáveis (sem framework de UI) | Componentes e estilos próprios, sem dependências de UI |
| Testes | `node:test` + `supertest`; coleção Postman | Executor de testes nativo do Node.js |
| Qualidade | ESLint + Prettier, no frontend | Erros apanhados cedo e código com o mesmo aspeto |

Versões principais, fixadas nos `package-lock.json`: Node.js 24, PostgreSQL 16, Express 5.3.0, Prisma 6.19.3, Zod 4.6.7, `jsonwebtoken` 9.0.3, `bcrypt` 6.0.0, `ws` 8.23.4, React 19.3.1, React Router 7.18.8 e Vite 8.4.6.

### Portas e endereços (desenvolvimento)

| Componente | Endereço |
| --- | --- |
| API REST | `http://localhost:3000/api/v1` |
| WebSockets | `ws://localhost:3000/ws` |
| Swagger UI | `http://localhost:3000/api/docs` |
| Frontend | `http://localhost:5173` |
| PostgreSQL | `localhost:5432` (base `reservalab`; testes em `reservalab_teste`) |
| Recetor de webhooks de demonstração | `http://localhost:4000/webhook` |

Para a demonstração na rede local, a API escuta em `0.0.0.0` (a porta muda com `PORTA`) e o site e o cliente recebem o endereço dela por variáveis de ambiente.

## Instalação, configuração e execução

### Pré-requisitos

- Node.js 24 LTS
- Docker Desktop **aberto** (em Windows, com WSL 2)
- Git

### Passos

Os comandos são para PowerShell e começam na pasta do projeto. Em macOS ou Linux só muda o `Copy-Item`, que passa a `cp`.

**1. Obter o projeto e criar os ficheiros de configuração**

```text
git clone https://github.com/RodrigoIPSantarem/ReservaLab.git
cd ReservaLab
Copy-Item .env.example .env
Copy-Item backend/.env.example backend/.env
```

Depois, abrir os dois ficheiros, preencher e gravar **antes** do passo 2, porque a base de dados fica com a palavra-passe que lá estiver quando arranca pela primeira vez:

- Em `.env`, uma palavra-passe à escolha em `POSTGRES_PASSWORD`, só com letras e números, porque também vai dentro de um endereço.
- Em `backend/.env`, a mesma palavra-passe no lugar de `PALAVRA_PASS_AQUI`, nas duas ligações.
- Em `backend/.env`, o `JWT_SEGREDO`, com o resultado deste comando:

```text
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Nenhum ficheiro `.env` vai para o Git.

**2. Arrancar a base de dados**

```text
docker compose up -d --wait
```

**3. Preparar e arrancar a API** (primeiro terminal)

```text
cd backend
npm ci
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev
```

A API fica em `http://localhost:3000/api/v1` e o Swagger UI em `http://localhost:3000/api/docs`. O `npm ci` instala as versões exatas do projeto, o `prisma generate` cria o cliente da base de dados e o `migrate deploy` cria as tabelas. O `npm run seed` apaga o que existir e carrega os dados de demonstração.

**4. Arrancar o site** (segundo terminal)

```text
cd frontend
npm ci
npm run dev
```

O site fica em `http://localhost:5173`.

**5. Cliente de linha de comandos** (terceiro terminal, opcional). Não tem dependências para instalar:

```text
cd cliente
node src/reservalab.js login --email estudante1@reservalab.local
node src/reservalab.js minhas
```

Os outros comandos estão em [`cliente/README.md`](cliente/README.md).

**6. Recetor de webhooks de demonstração** (opcional). Também não tem dependências:

1. No Swagger UI, entrar como ADMIN, copiar o token para **Authorize** e criar uma subscrição em `POST /webhooks`, com o endereço `http://localhost:4000/webhook`.
2. Copiar o `segredo` da resposta, que só aparece dessa vez, e arrancar o recetor com ele:

```text
cd ferramentas/recetor-webhook
node recetor.js --segredo SEGREDO_DA_RESPOSTA
```

3. Em `POST /webhooks/{id}/teste`, enviar um `ping`. O recetor escreve `RECEBIDO ping` e `assinatura válida`.

Com `--falhar 2`, o recetor recusa os dois primeiros pedidos, para se verem as novas tentativas em `GET /webhooks/{id}/entregas`.

### Usar a partir de outro computador da rede

Só o PostgreSQL corre em Docker; o resto corre com Node.js. A API já escuta em toda a rede. Sendo `192.168.1.20` o endereço do computador que a tem:

- **Cliente:** definir `RESERVALAB_API_URL` como `http://192.168.1.20:3000/api/v1` e `RESERVALAB_WS_URL` como `ws://192.168.1.20:3000/ws`.
- **Site:** criar `frontend/.env` a partir de `frontend/.env.example`, com o mesmo endereço, pôr `CORS_ORIGEM=http://192.168.1.20:5173` em `backend/.env` e arrancar o site com `npx vite --host`.

### Problemas frequentes

| Sintoma | Causa e solução |
| --- | --- |
| `P1001: Can't reach database server` | O Docker Desktop está fechado ou o contentor parado. Abrir e repetir `docker compose up -d --wait` |
| `@prisma/client did not initialize yet` | Falta gerar o cliente: `npx prisma generate`, em `backend/` |
| `P1000: Authentication failed` | A palavra-passe de `backend/.env` não é a que a base de dados tinha quando foi criada. Acertar, ou apagar tudo com `docker compose down -v` e recomeçar no passo 2 |
| `ECONNRESET` nos testes, ou “A ligar...” que não passa | Um bloqueador de anúncios está a filtrar as ligações locais. No AdGuard, desligar “Filter localhost” |

## Credenciais de demonstração

Contas fictícias, criadas pelo `npm run seed`. A palavra-passe de todas é `password_de_exemplo`.

| Papel | Email |
| --- | --- |
| ADMIN | `admin@reservalab.local` |
| DOCENTE | `docente1@reservalab.local`, `docente2@reservalab.local` |
| ESTUDANTE | `estudante1@reservalab.local`, `estudante2@reservalab.local`, `estudante3@reservalab.local` |

## Modelo de dados (Prisma)

Cinco entidades: três centrais (Utilizador, Recurso, Reserva) e duas de apoio (subscrições e entregas de webhooks). O esquema está em `backend/prisma/schema.prisma` e as migrações em `backend/prisma/migrations/`.

### Entidades e atributos

**Utilizador**

| Atributo | Tipo | Restrições e notas |
| --- | --- | --- |
| id | inteiro | Chave primária, autoincremento |
| nome | texto | Obrigatório, 2 a 80 caracteres |
| email | texto | Único; guardado sempre em minúsculas |
| passwordHash | texto | bcrypt (custo 12); nunca sai da camada de serviço |
| papel | enum Papel (ESTUDANTE, DOCENTE, ADMIN) | Valor por omissão ESTUDANTE; nunca vem do corpo do pedido de registo |
| ativo | booleano | Por omissão verdadeiro; utilizador inativo não faz login |
| criadoEm | data/hora | Preenchido pela base de dados |

**Recurso**

| Atributo | Tipo | Restrições e notas |
| --- | --- | --- |
| id | inteiro | Chave primária |
| nome | texto | Único, 3 a 100 caracteres (ex.: “Sala 2.14”, “Portátil 07”) |
| tipo | enum TipoRecurso (SALA, EQUIPAMENTO) | Obrigatório |
| descricao | texto | Opcional, até 500 caracteres |
| localizacao | texto | Opcional (ex.: “Edifício B, piso 2”) |
| capacidade | inteiro | Obrigatório para SALA (1 a 200); vazio para EQUIPAMENTO (regra validada no serviço) |
| requerAprovacao | booleano | Por omissão falso |
| ativo | booleano | Por omissão verdadeiro (R5, R9) |
| criadoEm, atualizadoEm | data/hora | Automáticos |

**Reserva**

| Atributo | Tipo | Restrições e notas |
| --- | --- | --- |
| id | inteiro | Chave primária |
| recursoId | inteiro | Chave estrangeira para Recurso |
| utilizadorId | inteiro | Chave estrangeira para Utilizador (o dono) |
| inicio, fim | data/hora | Guardadas em UTC; R1 |
| numPessoas | inteiro | Só para SALA; 1 até à capacidade (R4) |
| finalidade | texto | Obrigatório, 3 a 200 caracteres (ex.: “Estudo de grupo para AMI”) |
| estado | enum EstadoReserva (PENDENTE, APROVADA, REJEITADA, CANCELADA) | R6 |
| motivoRejeicao | texto | Só quando REJEITADA (R8) |
| decididoPorId | inteiro | Chave estrangeira opcional para Utilizador (o ADMIN que aprovou ou rejeitou) |
| decididoEm, canceladoEm, criadoEm | data/hora | Histórico |

Índice em (recursoId, inicio, fim) para a verificação de sobreposição e para a grelha ficarem rápidas.

**WebhookSubscricao**

| Atributo | Tipo | Restrições e notas |
| --- | --- | --- |
| id | inteiro | Chave primária |
| url | texto | http ou https; anfitrião tem de estar na lista permitida (proteção SSRF) |
| eventos | lista de texto | Subconjunto dos eventos da secção de webhooks |
| segredo | texto | Gerado pelo servidor; mostrado uma única vez, na criação |
| ativo | booleano | |
| criadoPorId | inteiro | Chave estrangeira para Utilizador (ADMIN) |
| criadoEm | data/hora | Preenchido pela base de dados |

**WebhookEntrega** (registo de cada tentativa de envio): id, subscricaoId, evento, payload (JSON), codigoHttp, tentativa, sucesso, erro, criadoEm. Serve para depurar e para confirmar as tentativas repetidas.

### Relações

- Utilizador 1 — N Reserva (dono).
- Recurso 1 — N Reserva.
- Utilizador 1 — N Reserva (decididoPor; segunda relação com nome próprio no Prisma).
- Utilizador 1 — N WebhookSubscricao; WebhookSubscricao 1 — N WebhookEntrega.

Apagar um Recurso ou Utilizador com reservas é impedido (`onDelete: Restrict`); por isso existem os campos `ativo`. A exceção são as entregas de webhooks: apagam-se com a subscrição (`onDelete: Cascade`), porque sem ela não servem para nada.

### Sobreposição e concorrência (R2)

Dois pedidos ao mesmo tempo para o mesmo horário poderiam passar ambos a verificação “não há conflito”. Por isso a verificação e a inserção correm dentro de uma transação Prisma com isolamento `Serializable`; se a base de dados abortar uma das transações (erro `P2034`), a API repete-a até 5 vezes, com uma espera curta ao acaso. À segunda vez já vê a reserva do outro pedido e responde 409. Há testes que disparam dois pedidos em simultâneo, para a mesma sala e para salas diferentes.

### Preparação e dados iniciais

- `docker compose up -d` arranca o PostgreSQL e, da primeira vez, cria também a base dos testes (`docker/initdb`).
- `npx prisma generate` cria o cliente que o código usa e `npx prisma migrate deploy` cria as tabelas.
- `npm run seed` carrega: 1 ADMIN, 2 DOCENTE, 3 ESTUDANTE, 8 recursos (5 salas e 3 equipamentos; o Laboratório 3.02 e o Projetor 02 exigem aprovação) e 15 reservas em todos os estados, com datas relativas a “hoje” para a grelha nunca aparecer vazia.
- As credenciais de demonstração estão na secção [Credenciais de demonstração](#credenciais-de-demonstração).

## API REST: endpoints e erros

Base: `/api/v1`. Todos os pedidos e respostas em JSON. Esta é a API pública do projeto: o frontend e o cliente de linha de comandos usam exatamente os mesmos endpoints, descritos em `docs/openapi.yaml` e consultáveis no Swagger UI em `http://localhost:3000/api/docs`. O Swagger UI abre-se no computador da API: a partir de outro computador da rede a página fica em branco.

**Autenticação:** `POST /auth/login` devolve um token JWT, válido 30 minutos, que se envia em todos os pedidos protegidos no cabeçalho `Authorization: Bearer <token>`. As operações marcadas como Público não precisam de token.

### Endpoints

| Método | Caminho | Acesso | O que faz |
| --- | --- | --- | --- |
| POST | /auth/registo | Público | Cria conta ESTUDANTE |
| POST | /auth/login | Público | Devolve o token JWT e os dados públicos do utilizador |
| GET | /auth/eu | Autenticado | Dados do utilizador da sessão |
| GET | /recursos | Público | Lista com `?tipo=`, `?pesquisa=`, `?pagina=`, `?limite=` (máx. 50) |
| GET | /recursos/:id | Público | Detalhe de um recurso |
| GET | /recursos/:id/ocupacao | Público | Intervalos ocupados entre `?de=` e `?ate=` (máx. 14 dias), sem nomes (R10) |
| POST | /recursos | ADMIN | Cria recurso |
| PATCH | /recursos/:id | ADMIN | Edita, ativa ou desativa |
| DELETE | /recursos/:id | ADMIN | Apaga, só sem reservas associadas (R9) |
| GET | /reservas | Autenticado | As minhas; o ADMIN vê todas, com filtros `?estado=` e `?recursoId=` |
| GET | /reservas/:id | Dono ou ADMIN | Detalhe; reserva alheia dá 404 (R11) |
| POST | /reservas | ESTUDANTE, DOCENTE | Cria reserva (R1 a R6) |
| POST | /reservas/:id/cancelar | Dono ou ADMIN | Cancela (R7) |
| POST | /reservas/:id/aprovar | ADMIN | Aprova (R8) |
| POST | /reservas/:id/rejeitar | ADMIN | Rejeita com `motivo` (R8) |
| GET | /utilizadores | ADMIN | Lista utilizadores (paginada) |
| PATCH | /utilizadores/:id/papel | ADMIN | Muda o papel; um ADMIN não pode tirar o papel a si próprio |
| GET, POST | /webhooks | ADMIN | Lista e cria subscrições |
| DELETE | /webhooks/:id | ADMIN | Remove subscrição |
| POST | /webhooks/:id/teste | ADMIN | Envia um evento `ping` de teste |
| GET | /webhooks/:id/entregas | ADMIN | Últimas 50 tentativas de entrega |
| GET | /saude | Público | Estado da API e da ligação à base de dados |

**Porque são as transições ações (`POST /reservas/:id/aprovar`) e não `PATCH` com `{ "estado": "APROVADA" }`?** Porque assim o cliente nunca escolhe o estado: cada ação tem as suas regras e permissões, e é impossível um estudante enviar `estado: APROVADA`. Protege contra *mass assignment* (ver `docs/DECISOES.md`).

### Formato das respostas

- Sucesso com um objeto: o próprio objeto (DTO), por exemplo uma reserva com `recurso: { id, nome }` incluído.
- Listas: `{ "dados": [...], "pagina": 1, "limite": 20, "total": 57 }`.
- Erro, sempre igual: `{ "erro": { "codigo": "CONFLITO_HORARIO", "mensagem": "Já existe uma reserva neste horário.", "detalhes": [ ... ] } }`. O campo `detalhes` só aparece em erros de validação (campo e motivo).
- A exceção é o `GET /saude`, que responde `{ "estado": "ok" }` ou, com o código 503, `{ "estado": "down" }`.
- Datas em ISO 8601 com fuso (`2027-01-15T14:00:00Z`); o frontend converte para a hora de Lisboa.
- Reservas, utilizadores e webhooks saem através de funções de mapeamento (`paraReservaPublica`, `paraUtilizadorPublico`, `paraWebhookPublico`), para não vazar `passwordHash` ou o segredo dos webhooks. Os recursos não têm campos sensíveis e saem como estão na base de dados.

### Códigos HTTP

| Código | Quando |
| --- | --- |
| 200 / 201 / 202 / 204 | Sucesso / criado / aceite, continua em segundo plano / sem conteúdo |
| 400 VALIDACAO | Corpo ou parâmetros inválidos (formato, obrigatoriedade, limites) |
| 401 NAO\_AUTENTICADO | Sem token, token inválido ou expirado, login falhado |
| 403 SEM\_PERMISSAO | Autenticado mas sem o papel necessário |
| 404 NAO\_ENCONTRADO | Não existe ou não pertence ao utilizador (R11) |
| 409 | Conflito de estado: horário ocupado, email já registado, recurso com reservas |
| 413 CORPO\_DEMASIADO\_GRANDE | Corpo do pedido com mais de 10 kB |
| 415 VALIDACAO | Charset ou compressão do corpo não suportados |
| 422 | Regra de negócio violada com dados bem formados (limite, capacidade, prazo, estado, mudar o próprio papel) |
| 429 DEMASIADOS\_PEDIDOS | Rate limiting |
| 500 ERRO\_INTERNO | Erro inesperado; mensagem genérica, detalhe só no log do servidor |

## WebSockets e webhooks (técnicas alternativas)

O enunciado pede REST mais uma técnica alternativa (WebSockets) e uma alternativa assíncrona (webhooks), ambas com justificação funcional. As duas nascem dos mesmos eventos internos emitidos pelo serviço de reservas, depois de a transação ser confirmada.

| Técnica | Problema que resolve | Quem usa |
| --- | --- | --- |
| REST | Operações pedido-resposta: consultar, criar, cancelar, aprovar | Frontend, cliente de linha de comandos, terceiros |
| WebSockets | Quem está a ver a grelha de uma sala tem de ver a ocupação mudar no momento, sem recarregar; o estudante tem de saber logo que o pedido foi aprovado ou rejeitado | Frontend (grelha e notificações), cliente de linha de comandos (comando `ouvir`) |
| Webhooks | Sistemas externos (calendário da escola, bot do Discord do curso) querem ser avisados quando algo muda, sem fazerem polling à API | Sistemas externos; na demonstração, o recetor de webhooks |

### WebSockets

Endereço: `ws://localhost:3000/ws` (o mesmo servidor HTTP do Express). Todas as mensagens são JSON com um campo `tipo`.

| Sentido | Tipo | Conteúdo | Notas |
| --- | --- | --- | --- |
| Cliente para servidor | `autenticar` | `{ token }` | Opcional. O token vai na primeira mensagem e não no URL, porque os URLs ficam nos logs |
| Cliente para servidor | `subscrever` | `{ recursoId }` | Entra na “sala” desse recurso; máximo de 10 subscrições por ligação |
| Cliente para servidor | `anular_subscricao` | `{ recursoId }` | Sai da sala |
| Servidor para cliente | `subscrito` | `{ recursoId }` | Confirma a subscrição: a partir daqui não se perde nenhum aviso |
| Servidor para cliente | `ocupacao.atualizada` | `{ recursoId, inicio, fim, ocupado }` | Para todos os subscritores do recurso; sem nomes (R10) |
| Servidor para cliente | `reserva.decidida` | `{ reservaId, estado, motivoRejeicao? }` | Só para o dono, e só se a ligação estiver autenticada |
| Servidor para cliente | `erro` | `{ codigo, mensagem }` | Mensagem inválida, recurso inexistente, token inválido |

Regras de implementação:

- Validar cada mensagem recebida (JSON válido, `tipo` conhecido, tamanho máximo de 1 kB); mensagens inválidas recebem `erro` e não derrubam o servidor. Uma mensagem acima de 1 kB, ou mais de 60 mensagens em 30 s, fecham essa ligação.
- Ping/pong a cada 30 s para fechar ligações mortas.
- No frontend, se a ligação cair, voltar a ligar com espera crescente (1 s, 2 s, 4 s, até 30 s) e voltar a pedir a ocupação por REST, porque podem ter-se perdido eventos.
- O WebSocket só notifica; as alterações fazem-se sempre por REST. Assim todas as regras e permissões ficam num único sítio.

### Webhooks

Eventos disponíveis: `reserva.criada`, `reserva.aprovada`, `reserva.rejeitada`, `reserva.cancelada`, `recurso.desativado` e `ping`. O `ping` não se subscreve: só é enviado quando o ADMIN pede um teste.

Nos eventos de reservas, `dados` tem `id`, `recursoId`, `utilizadorId`, `inicio`, `fim`, `estado` e `motivoRejeicao`. Uma reserva que não precisa de aprovação só emite `reserva.criada`, já com o estado `APROVADA`. No `recurso.desativado`, `dados` tem `id` e `nome`.

Cada entrega é um `POST` JSON para o URL subscrito, com:

- Corpo: `{ "id": "<id da entrega>", "evento": "reserva.aprovada", "ocorridoEm": "...", "dados": { ... } }`, sem dados pessoais além do id do utilizador.
- Cabeçalho `X-ReservaLab-Evento` com o nome do evento.
- Cabeçalho `X-ReservaLab-Assinatura` com o HMAC-SHA256 do corpo, em hexadecimal, calculado com o segredo da subscrição. O recetor recalcula e compara: prova que o pedido veio do ReservaLab e não foi alterado.
- Cabeçalho `X-ReservaLab-Entrega` com o id da entrega, para o recetor ignorar repetições (idempotência).

Regras de entrega:

- Assíncrona: a resposta ao utilizador não espera pelo envio do webhook.
- Limite de 5 s por tentativa; até 3 tentativas, a segunda 1 s depois da primeira e a terceira 5 s depois da segunda; cada tentativa fica registada em WebhookEntrega. Só uma resposta 2xx conta como sucesso.
- Proteção SSRF: só são aceites URLs cujo anfitrião esteja na variável `WEBHOOK_ANFITRIOES_PERMITIDOS` (na demonstração, `localhost` e `127.0.0.1`). Os redirecionamentos não são seguidos, porque podiam levar a um endereço proibido.
- Limitação conhecida: as tentativas pendentes ficam em memória e perdem-se se a API reiniciar. Uma fila persistente fica fora do âmbito.

Para a demonstração há um pequeno **recetor de webhooks** (`ferramentas/recetor-webhook`) que escuta na porta 4000, verifica a assinatura e escreve no terminal os eventos recebidos. Para testar as tentativas repetidas, aceita uma opção que o faz responder 500 às primeiras N entregas.

### Documentação dos eventos

As mensagens WebSocket e os eventos de webhook estão descritos em `docs/asyncapi.yaml` (AsyncAPI 3.0, matéria da aula 5): nome de cada mensagem, sentido, formato do conteúdo e exemplos.

Para o ver formatado, colar o conteúdo em [AsyncAPI Studio](https://studio.asyncapi.com/).

## Programa cliente independente

O cliente é uma ferramenta de linha de comandos em Node.js, `reservalab`, na pasta `cliente/`, com o seu próprio `package.json` e o seu próprio README. Não importa nada do frontend nem do backend: só conhece a documentação da API (REST e WebSockets). As instruções próprias estão em `cliente/README.md`.

### Comandos

| Comando | Tipo | Exemplo |
| --- | --- | --- |
| `login` | Autenticação | `reservalab login --email ana@exemplo.pt` (palavra-passe pedida sem eco no terminal) |
| `sair` | Autenticação | Apaga o token guardado |
| `recursos` | Consulta | `reservalab recursos --tipo SALA --pesquisa 2.1` |
| `disponibilidade` | Consulta | `reservalab disponibilidade 3 --dia 2027-01-15` (blocos livres desse dia) |
| `reservar` | Alteração | `reservalab reservar 3 --inicio 2027-01-15T14:00 --fim 2027-01-15T16:00 --pessoas 4 --finalidade "Estudo AMI"` |
| `minhas` | Consulta | Lista as minhas reservas |
| `cancelar` | Alteração | `reservalab cancelar 12` |
| `pendentes`, `aprovar`, `rejeitar` | Alteração (ADMIN) | `reservalab rejeitar 12 --motivo "Sala em manutenção"` |
| `ouvir` | WebSockets | `reservalab ouvir 3` mostra ao vivo as alterações da grelha do recurso 3 e as decisões sobre as minhas reservas |

Cumpre os mínimos do enunciado: consultas (`recursos`, `disponibilidade`), alterações (`reservar`, `cancelar`), respeito pelas permissões (um estudante a correr `aprovar` recebe a mensagem de 403) e uma técnica alternativa (`ouvir`, por WebSockets).

### Decisões

- Argumentos lidos com `parseArgs` de `node:util` e pedidos com `fetch` nativo: quase sem dependências, tudo fácil de explicar. O WebSocket é o que já vem com o Node 22 ou superior.
- Configuração por variáveis `RESERVALAB_API_URL` e `RESERVALAB_WS_URL`, com valores por omissão para `localhost`, para correr noutro computador da rede local.
- O token fica num ficheiro na pasta pessoal do utilizador, fora do projeto, e nunca é escrito no terminal.
- Saída em tabela legível; opção `--json` para quem quiser usar o resultado noutro programa.

### Tratamento de erros

| Situação | Mensagem ao utilizador | Código de saída |
| --- | --- | --- |
| API desligada (ligação recusada ou sem resposta em 5 s) | “Não foi possível contactar a API em http://... Confirme que está a correr.” | 2 |
| 401 | “Sessão inexistente ou expirada. Execute: reservalab login” | 3 |
| 403 | “Não tem permissão para esta operação.” | 3 |
| 400, 409, 422 | A `mensagem` devolvida pela API e os `detalhes` por campo | 1 |
| Argumentos em falta ou inválidos | Ajuda do comando | 64 |
| WebSocket cai no `ouvir` | “Ligação perdida, a tentar de novo...” e nova ligação | — |

## Autenticação, autorização e segurança

A autenticação é feita com JWT no cabeçalho `Authorization: Bearer <token>`, igual para o frontend e para o cliente de linha de comandos. A autorização é decidida sempre no backend, com o papel lido da base de dados.

### Autenticação

- **Registo:** valida nome, email e palavra-passe (mínimo 10 caracteres, como na aula); normaliza o email para minúsculas; o papel é sempre ESTUDANTE, mesmo que o corpo traga `papel`.
- **Login:** a mesma mensagem e o mesmo tempo de resposta para “email inexistente” e “palavra-passe errada” (compara-se com um hash fictício quando o email não existe), para não revelar que contas existem. Máximo de 5 tentativas por minuto por IP e email; as falhas ficam no log do servidor, sem a palavra-passe.
- **Token:** JWT assinado com HS256, segredo na variável `JWT_SEGREDO` (mínimo 32 caracteres), validade de 30 minutos, conteúdo mínimo (`sub` = id do utilizador). Depois de expirar, volta-se a fazer login (refresh tokens ficam como limitação declarada).
- **Nos WebSockets:** o token é o mesmo e vai na primeira mensagem, não no endereço. Sem token, a ligação só recebe a ocupação, que é pública.
- **No frontend:** o token fica em `sessionStorage` (desaparece ao fechar o separador). O risco de XSS fica mitigado porque o React escapa o conteúdo e não se usa `dangerouslySetInnerHTML`. (ver `docs/DECISOES.md`).

### Autorização

- Middleware `exigirAutenticacao`: valida o token e **vai buscar o utilizador à base de dados** em cada pedido. Assim, se o papel mudar, ou se a conta for desativada diretamente na base de dados, o efeito é imediato; o papel nunca é lido do token nem do pedido.
- Middleware `exigirPapel('ADMIN')`: RBAC por rota; cada rota privada declara explicitamente a sua política (“cobertura total”, como na aula).
- **Propriedade dos dados:** as consultas de reservas filtram por `utilizadorId` no serviço (`where: { id, utilizadorId }`), o que impede IDOR; reserva alheia dá 404 (R11).
- Os identificadores do utilizador vêm sempre de `req.utilizador`, nunca do corpo ou da query string.

### Medidas de segurança (modelo STRIDE da aula)

| Ameaça | Exemplo no ReservaLab | Controlo implementado |
| --- | --- | --- |
| Spoofing | Usar o token de outra pessoa | Tokens curtos (30 min), segredo forte, utilizador inativo bloqueado |
| Tampering | Mudar o papel dentro do JWT ou o estado de uma reserva | Assinatura verificada; papel lido da base de dados; transições só por ações; listas fechadas de campos aceites: o Zod deita fora os que não estão previstos |
| Repudiation | “Eu não cancelei essa reserva” | A reserva guarda quem decidiu e as datas da decisão e do cancelamento; decisões e logins falhados ficam também no log do servidor |
| Information disclosure | Ver reservas alheias; `passwordHash` na resposta | Filtro por dono, 404 para alheios, DTOs, grelha pública sem nomes, segredo do webhook mostrado só uma vez |
| Denial of service | Milhares de logins por segundo; corpos enormes | `express-rate-limit` (global: 100 pedidos/min; login: 5/min), `express.json({ limit: '10kb' })`, paginação com máximo; nos WebSockets, 1 kB por mensagem, 60 mensagens em 30 s e 10 subscrições por ligação |
| Elevation of privilege | ESTUDANTE chama rotas de ADMIN | `exigirPapel` em todas as rotas de gestão, testado |

Outras medidas:

- `helmet` para cabeçalhos de segurança; CORS só para a origem do frontend (`CORS_ORIGEM`), sabendo que o CORS protege o browser e não a API.
- Prisma com consultas parametrizadas; proibido usar `$queryRawUnsafe`.
- Webhooks com assinatura HMAC e lista de anfitriões permitidos (SSRF).
- O log do servidor nunca tem tokens, palavras-passe nem o motivo de uma rejeição; os erros 500 respondem com uma mensagem genérica.
- Segredos só em `.env` (no `.gitignore`); `.env.example` com nomes e valores de exemplo.
- `npm audit` às dependências; o que ficou por resolver está nas [limitações conhecidas](#limitações-conhecidas).

### Variáveis de ambiente

| Onde | Variável | Para que serve |
| --- | --- | --- |
| `.env` | `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT` | Criar a base de dados no Docker |
| `backend/.env` | `DATABASE_URL` | Ligação à base de dados. Usa `127.0.0.1` porque em alguns computadores com Windows o `localhost` falha |
| `backend/.env` | `DATABASE_URL_TESTE` | Base usada pelo `npm test`, que apaga tudo. O nome tem de acabar em `_teste` |
| `backend/.env` | `PORTA` | Porta da API (3000 se faltar) |
| `backend/.env` | `CORS_ORIGEM` | Endereço do site, o único que o browser deixa usar a API |
| `backend/.env` | `JWT_SEGREDO` | Assina os tokens. Com menos de 32 caracteres a API não arranca |
| `backend/.env` | `JWT_VALIDADE` | Duração dos tokens (`30m` se faltar) |
| `backend/.env` | `WEBHOOK_ANFITRIOES_PERMITIDOS` | Anfitriões para onde se podem enviar webhooks, separados por vírgulas. Se faltar, valem localhost e 127.0.0.1 |
| `frontend/.env` | `VITE_API_URL`, `VITE_WS_URL` | Endereços da API. Só é preciso se não forem os de `localhost` |
| Ambiente do cliente | `RESERVALAB_API_URL`, `RESERVALAB_WS_URL` | O mesmo, para o cliente de linha de comandos |

## Interface: páginas, componentes e aspeto gráfico

A interface é uma aplicação React de página única com nove páginas e um formulário em janela modal, construída sobre um pequeno conjunto de componentes próprios. O aspeto é sóbrio e institucional, com a grelha semanal como peça central.

### Páginas

| Rota | Página | Quem vê | Conteúdo principal |
| --- | --- | --- | --- |
| `/` | Catálogo | Todos | Pesquisa, filtro por tipo, cartões de recursos, paginação |
| `/recursos/:id` | Detalhe e grelha | Todos (reservar só com sessão) | Dados do recurso, grelha semanal ao vivo, navegação entre semanas |
| `/recursos/:id` (modal) | Nova reserva | ESTUDANTE, DOCENTE | Formulário aberto ao clicar num bloco livre da grelha |
| `/entrar`, `/registo` | Login e registo | Sem sessão | Formulários com validação |
| `/as-minhas-reservas` | As minhas reservas | Autenticado | Separadores Próximas / Passadas, estado, cancelar |
| `/admin/pedidos` | Pedidos pendentes | ADMIN | Lista de PENDENTE, aprovar, rejeitar com motivo |
| `/admin/recursos` | Gestão de recursos | ADMIN | Tabela, criar, editar, desativar |
| `/admin/utilizadores` | Utilizadores | ADMIN | Lista de contas, mudar o papel |
| `*` | Página não encontrada | Todos | Mensagem e ligação para o catálogo |

A gestão de webhooks faz-se pela API (Swagger UI ou coleção Postman). As rotas de ADMIN ficam escondidas no menu para quem não é ADMIN, mas isso é só conveniência: a proteção real é a do backend.

### Componentes reutilizáveis

- **Base:** `Botao`, `CampoTexto`, `CampoSelecao`, `Cartao`, `EtiquetaEstado`, `Modal`, `Notificacao` (toast), `Tabela`, `Paginacao`.
- **Estados de ecrã:** `Carregando` (indicador circular e “A carregar...”), `EstadoVazio` (mensagem e, quando faz sentido, ação sugerida), `EstadoErro` (mensagem e botão “Tentar de novo”). São usados nas páginas que pedem dados à API.
- **Estrutura:** `Layout` (barra de topo e conteúdo), `BarraTopo` (logótipo, menu conforme o papel, utilizador, sair), `RotaProtegida` (redireciona para `/entrar` ou mostra “sem permissão”).
- **Específicos:** `GrelhaSemanal`, `FormularioReserva`, `ListaReservas`, `AvisoDecisao`.
- **Lógica partilhada:** `servicos/api.js` (um único sítio que faz `fetch`, junta o token e converte erros), contexto `SessaoContexto` (utilizador, entrar e sair), hook `useWebSocket` (liga, subscreve e volta a ligar).

Os formulários validam no browser antes de enviar: no registo, no login e na reserva, os dados pedidos e o seu formato; na gestão de recursos e na rejeição, os campos obrigatórios. Os erros devolvidos pelo servidor (`detalhes`) são mostrados junto do campo, porque a validação do servidor é a que conta.

### Aspeto gráfico

- **Identidade:** nome ReservaLab com um logótipo simples de texto; tom profissional, próximo de um serviço da escola.
- **Tipografia:** Inter (ou a fonte do sistema), 16 px no texto, títulos a 600 de espessura.
- **Cores** (definidas como variáveis CSS num único ficheiro `estilos/tema.css`):

| Variável | Cor | Utilização |
| --- | --- | --- |
| `--cor-primaria` | #1F5F8B (azul-petróleo) | Botões principais, ligações, bloco livre com o rato por cima ou com o foco |
| `--cor-fundo` | #F6F7F9 | Fundo das páginas |
| `--cor-superficie` | #FFFFFF | Cartões, tabelas, modais |
| `--cor-texto` | #1C2430 | Texto principal |
| `--cor-texto-suave` | #5B6675 | Legendas, ajudas, CANCELADA |
| `--cor-sucesso` | #2E7D4F | APROVADA, mensagens de sucesso |
| `--cor-aviso` | #B26A00 | PENDENTE: contornos e fundos |
| `--cor-aviso-texto` | #8A5200 | PENDENTE: texto (o #B26A00 não chega ao contraste de 4,5:1) |
| `--cor-erro` | #B3261E | REJEITADA, erros |
| `--cor-neutra` | #8A94A3 | Contornos dos campos, botões desativados, indicador de carregamento |

- **Grelha semanal:** 7 colunas (dias) e linhas de 30 minutos entre as 08:00 e as 23:00. Livre a branco; ocupado a cinzento; a minha reserva aprovada a verde; a minha reserva pendente a âmbar com contorno tracejado; o bloco livre fica azul com o rato por cima ou com o foco. Cada estado tem também texto ou padrão, para não depender só da cor (acessibilidade). Em ecrãs pequenos passa a mostrar um dia de cada vez.
- **Espaçamento e forma:** múltiplos de 4 px (4, 8, 16, 24, 32); cantos arredondados de 8 px; sombras muito leves só em cartões e modais.
- **Acessibilidade:** contraste mínimo de 4,5:1, foco visível com o teclado, `label` em todos os campos, modais que fecham com Esc.
- **Responsivo:** pensado para portátil, a funcionar em telemóvel (as ligações do topo passam para a linha de baixo, tabelas com deslocamento horizontal).

## Testes

Os testes automatizados correm com `npm test` numa base de dados de teste separada, limpa antes de cada execução.

### Tipos de teste

| Tipo | Ferramenta | O que cobre |
| --- | --- | --- |
| Integração da API | `node:test` + `supertest` | Endpoints REST, regras R1 a R12, autenticação e autorização |
| Unitários | `node:test` | Funções puras: validação de blocos de 30 min, janela 08:00–23:00 e fuso de Lisboa |
| WebSockets | `node:test` + `ws` | Um cliente subscreve um recurso, outro cria uma reserva por REST, o primeiro recebe `ocupacao.atualizada` |
| Webhooks | `node:test` + servidor HTTP de teste | Entrega com assinatura válida; novas tentativas quando o recetor responde 500; endereços proibidos |
| Fluxos manuais | Coleção Postman em `postman/` | Os fluxos da demonstração |
| Cliente independente | `node:test` em `cliente/testes/` | O programa a correr contra uma API a fingir: login, reservar, disponibilidade, `--json`, API desligada e erros 401, 403, 409 e 400 |
| Interface | Lista de 21 verificações em `docs/testes-interface.md`, com capturas | Estados de carregamento, vazio e erro; validação dos formulários; grelha ao vivo em dois browsers |

### Evidências

Em `docs/evidencias/`:

- `npm-test.txt`: resultado de `npm test`.
- `interface/`: capturas do site, com a grelha ao vivo em dois browsers em `12-grelha-ao-vivov2.png`.
- `recetor-webhooks.txt`: o recetor a falhar duas vezes, a receber e a recusar uma assinatura falsa.
- `cliente.txt`: o cliente de linha de comandos, com um conflito e com a API desligada.

### Como correr
#### Testes do backend

Para executar estes testes:

- O servidor do PostgreSQL deve estar ligado no Docker.
- Na pasta `backend`, executar o comando `npm run test`.
- Devem passar 85 testes no total.
#### Testes do cliente

Os testes são executados na pasta `cliente` com o comando `npm run test`, sem a necessidade de ligar nenhum servidor.

Devem passar 9 testes no total.
#### Testes do Postman

Para executar estes testes:

- Os servidores do PostgreSQL (no Docker) e do backend (`npm run dev` na pasta `backend`) devem estar ligados.
- Na pasta `backend`, executar o comando `npm run seed` (necessário para executar ou repetir os testes).
- No Postman, escolher a opção "Use resources or import", e arrastar o ficheiro `ReservaLab.postman_collection.json` da pasta `postman` para a janela.
- Em "Collections", clicar na secção "ReservaLab", e depois em "Run".
- No total, os 24 testes dos 23 pedidos devem passar.

Nota: o teste "Login utilizador" poderá dar erro ao executar os testes do Postman. Se isto acontecer, escolher a opção "Rerun".

## Estrutura do repositório

Todo o código entra no ramo `main` por pull request; a organização do trabalho está em [`docs/PLANO.md`](docs/PLANO.md).

```text
reservalab/
  backend/
    src/
      app.js              configuração do Express (middlewares, rotas, erros)
      servidor.js         arranque HTTP + WebSockets
      config/             leitura e validação das variáveis de ambiente
      db/                 ligação do Prisma à base de dados
      rotas/              auth, recursos, reservas, utilizadores, webhooks
      servicos/           regras de negócio e acesso ao Prisma
      middlewares/        autenticação, papéis, validação, erros, rate limiting
      validacao/          esquemas Zod
      dto/                funções que escolhem o que sai nas respostas
      eventos/            emissor de eventos internos
      ws/                 servidor WebSocket e salas por recurso
      webhooks/           envio, assinatura e novas tentativas
      utils/              erros da aplicação, datas
    prisma/
      schema.prisma
      migrations/
      seed.js
    testes/
  frontend/
    src/
      paginas/
      componentes/
      contexto/
      hooks/
      servicos/
      utils/
      estilos/
  cliente/                programa cliente independente (package.json e README próprios)
  ferramentas/
    recetor-webhook/
  docs/
    openapi.yaml
    asyncapi.yaml
    DECISOES.md
    PLANO.md
    IA.md
    testes-interface.md
    esbocos/
    evidencias/
  postman/
  docker/initdb/          cria a base dos testes no primeiro arranque
  docker-compose.yml
  .env.example
  .gitignore
  .nvmrc
  README.md
```

## Limitações conhecidas

- Sem refresh tokens: depois de 30 minutos é preciso voltar a fazer login.
- As novas tentativas de entrega de webhooks ficam em memória e perdem-se se a API reiniciar.
- O segredo de cada webhook fica legível na base de dados, porque é preciso para assinar cada envio.
- Sem tabela de auditoria: as ações relevantes ficam apenas no log do servidor.
- A gestão de webhooks não tem página própria no frontend; faz-se pela API.
- Uma ligação WebSocket já autenticada continua a receber as decisões do dono depois de o token expirar, até fechar o separador.
- Os contadores do limite de pedidos ficam em memória: recomeçam quando a API reinicia.
- “As minhas reservas” mostra só as 50 mais recentes.
- O `npm audit` indica 4 avisos na ferramenta de linha de comandos do Prisma 6 (`deepmerge-ts` e `effect`). Só desaparecem com o Prisma 8, que muda a configuração do projeto; essas bibliotecas não tratam pedidos dos utilizadores.
- Não há horários próprios por recurso, nem dias de encerramento ou férias: a janela das 08:00 às 23:00 é igual todos os dias.
- O seed e as contas servem só para demonstração: a palavra-passe está publicada neste README e o `npm run seed` apaga todos os dados.
- Não há forma de mudar ou recuperar a palavra-passe, nem de desativar uma conta pela API ou pelo site.
- Apagar um recurso só se faz pela API; o site permite desativar.
- Cortes do planeamento (D17): sem restrição `EXCLUDE` no PostgreSQL, sem identidade externa no cliente, sem integração contínua e sem relatório HTML do Newman.
- Fora do âmbito: reservas recorrentes, envio real de email, pagamentos.

## Distribuição do trabalho

| Área | Rodrigo Silva | Guilherme Caçador |
| --- | --- | --- |
| Backend | Autenticação, middlewares de segurança, reservas, ocupação, utilizadores, aprovação e rejeição, eventos internos, WebSockets, webhooks; Docker Compose, esquema, migrações, seed e base do backend | Recursos e `/saude` |
| Frontend | Entrar, registo, sessão, grelha semanal, formulário de reserva, as minhas reservas, utilizadores, notificações ao vivo, proteção das rotas | Projeto React, tema, `Layout`, `api.js`, componentes base, catálogo, pedidos pendentes, gestão de recursos, página 404 |
| Outros programas | Cliente de linha de comandos, recetor de webhooks | Coleção Postman |
| Documentação | OpenAPI das suas rotas, AsyncAPI, arquitetura, instalação, modelo de dados, segurança, `DECISOES.md` | OpenAPI das suas rotas, testes |
| Em conjunto | Modelo de dados | |

## Declaração de utilização de ferramentas de IA

| Ferramenta | Quem | Finalidade | Contributo |
| --- | --- | --- | --- |
| Claude (Anthropic) | Rodrigo Silva | Planeamento, explicação de conceitos, depuração de erros, revisão, documentação, geração de código e de testes | Tema, desenho da solução, protótipos dos ecrãs, divisão do trabalho, plano diário, organização do Docker em equipa, estrutura da documentação, registo inicial e propostas de decisões técnicas. Revisão do Docker Compose, do esquema Prisma e da primeira versão da autenticação, escritos pelo Rodrigo, e do seed, escrito por ele com exemplos e listas dados pela IA. Deu exemplos de sintaxe e indicou algumas linhas de configuração. A partir de 24 de dezembro gerou código: correções da autenticação, reservas, aprovação, eventos internos, WebSockets, webhooks, o recetor de webhooks, gestão de utilizadores, cliente de linha de comandos, páginas de sessão, de reservas e de utilizadores, o OpenAPI dessas rotas, o AsyncAPI e os respetivos testes. Fez revisões e correções do código (incluindo a regra R12 e uma função na página Pedidos pendentes), os testes da interface com as capturas, a revisão da coleção Postman e, a 30 de dezembro, uma revisão com vários agentes de IA |
| Grok Bot | Guilherme Caçador | Suporte | Ajuda no código e no desenvolvimento do frontend (incluindo tema.css), backend e testes do Postman. |
| Google (baseado no Gemini) | Guilherme Caçador | Suporte | Ajuda no desenvolvimento do tema.css e de ficheiros do frontend, pesquisas de sintaxe e pequenos trechos no código dos recursos. |

**Como o Rodrigo trabalhou com a IA.** O projeto foi feito com o apoio de IA. Na área do Rodrigo, foi ele que disse o que era para fazer (em que contexto e para quê), as decisões técnicas são dele, muitas delas a partir de propostas da IA, e nada entrou sem que entendesse o que estava a ser feito. O Docker Compose, o esquema da base de dados e a primeira versão da autenticação foram escritos por ele e revistos pela IA. Os dados de demonstração foram escritos por ele, com exemplos e listas dados pela IA, e revistos por ela. A partir de 24 de dezembro, a IA gerou grande parte do código e dos testes da sua área, a pedido dele.

O registo detalhado de cada utilização está em [`docs/IA.md`](docs/IA.md). A conversa do Rodrigo com o Claude está [partilhada para consulta](https://claude.ai/share/a2c3d2c4-bd56-4f10-ab20-f15b10be27b1).
