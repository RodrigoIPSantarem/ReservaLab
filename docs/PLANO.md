# ReservaLab — Plano de trabalho do grupo

Documento interno de organização do Projeto Aplicado de LEI022: quem faz o quê, por que ordem e com que regras. A descrição técnica da aplicação está no [README](../README.md); quando uma parte fica implementada, é lá que se atualiza.

Grupo: Rodrigo Silva e Guilherme Caçador · Meta de entrega: 29 de dezembro de 2026, até às 23:59 · Prazo oficial: 30 de dezembro · Defesa: 4 de janeiro de 2027

## Avisos do grupo

- **Grupo de dois autorizado pelo professor.** O enunciado pede 3 estudantes, mas o professor Filipe Madeira confirmou por email, a 21 de dezembro de 2026, que o projeto pode ser feito por 2 (Rodrigo e Guilherme). O email com a autorização fica guardado pelo grupo e está referido no README.
- **Prazo oficial a 30 de dezembro de 2026; a nossa meta é entregar a 29, até às 23:59.** O dia 30 fica como margem para imprevistos. O plano é diário e o âmbito foi reduzido ao que o enunciado exige (secção “Plano dia a dia”).
- **A defesa é individual.** Cada um tem de saber explicar as partes do outro. Por isso a divisão é por funcionalidades completas (backend + frontend + testes) e todo o código entra por pull request revisto pelo colega.
- **A utilização de IA tem de ser declarada** no README, mesmo que não usem.

## Porquê este tema

O tema foi escolhido por justificar **naturalmente** cada requisito do enunciado, em vez de maximizar funcionalidades. O enunciado avisa que as técnicas alternativas “têm de ter justificação funcional e não podem ser uma demonstração isolada”, e que “não se pretende maximizar o número de funcionalidades”.

### O que já sabem fazer (TP do semestre)

| TP | O que fizeram | Onde volta a ser usado |
| --- | --- | --- |
| TP1 | API REST em Node/Express, testes com node:test e Postman | Base do backend e dos testes |
| TP2 | WebSockets sobre o domínio livros | Grelha de ocupação ao vivo e notificações |
| TP3 | PostgreSQL + Prisma, relações | Modelo de dados e migrações |
| TP4 | Frontend React (Vite) sobre a API | Interface Web |
| TP5 | Segurança aplicacional: JWT, RBAC, propriedade, limites | Autenticação, autorização e testes de segurança |
| Aulas 3 e 5 | OpenAPI 3.0, polling/SSE/WebSocket/webhook, AsyncAPI | Contrato da API pública e dos eventos |

O tema escolhido tem de reaproveitar tudo isto sem esforço artificial.

### Alternativas consideradas

| Tema | Regras de negócio | Tempo real faz sentido? | Risco | Veredicto |
| --- | --- | --- | --- | --- |
| **ReservaLab** — reservas de salas e equipamentos da escola | Fortes: sobreposição de horários, aprovação, limites por papel, prazos de cancelamento | Sim: vários utilizadores a ver a mesma sala; decisão do técnico chega ao estudante | Baixo | **Recomendado** |
| Encomendas de cantina/bar com painel da cozinha | Médias: estados da encomenda, stock | Sim | Médio: é quase o exemplo da aula 5 (encomenda expedida), parece cópia | Alternativa |
| Helpdesk de tickets de informática | Médias: atribuição, prioridade, SLA | Sim | Médio: é o exemplo do mini manual do teste (tickets) | Alternativa |
| Continuar a biblioteca (livros) dos TP | Fracas: empréstimo/devolução | Pouco | Parece reaproveitamento; o Guilherme teve outro domínio | Evitar |

### Porque o ReservaLab

- **A regra da sobreposição de horários** é uma regra de negócio a sério: dá testes interessantes, obriga a uma transação na base de dados (condição de corrida) e é ótima para a defesa.
- **Três papéis com permissões diferentes** (estudante, docente, técnico/admin) mais propriedade dos dados (“só cancelas as tuas reservas”) cobrem tudo o que o TP5 ensinou.
- **WebSockets têm justificação real:** dois estudantes a olhar para a mesma sala veem o horário ocupar-se no momento, e o cliente subscreve/cancela salas dinamicamente (comunicação nos dois sentidos).
- **Webhooks têm justificação real:** sistemas externos (calendário da escola, bot do Discord do curso) querem saber quando uma reserva é aprovada sem fazer polling.
- **O cliente independente é natural:** uma ferramenta de linha de comandos para consultar disponibilidade e reservar rapidamente.
- **O cenário é simulado** (uma escola imaginada), mas fácil de reconhecer, o que ajuda a apresentação.

## Divisão de trabalho Rodrigo / Guilherme

A divisão é por fatias verticais: cada um faz a sua funcionalidade de ponta a ponta (serviço, rota, validação, testes, página e documentação OpenAPI). O Rodrigo fica com a identidade, o núcleo das reservas, os WebSockets e os webhooks; o Guilherme com o catálogo e a gestão do ADMIN. A divisão foi revista a 26 de dezembro (ver “Revisão a 26 de dezembro”).

| Área | Rodrigo | Guilherme |
| --- | --- | --- |
| Fundações | Docker Compose, Prisma (esquema, migrações, seed), configuração e erros do backend | Projeto React, tema CSS, `Layout`, `api.js`, componentes base, ESLint e Prettier |
| Backend | Autenticação, middlewares de segurança, reservas (R1 a R4, R6, R7, R10, R11), ocupação, utilizadores, aprovação e rejeição (R8), eventos internos, WebSockets, webhooks | Recursos (R5, R9), `/saude` |
| Frontend | Entrar, registo, sessão, grelha semanal, formulário de reserva, as minhas reservas, utilizadores, notificações ao vivo | Catálogo, pedidos pendentes, gestão de recursos |
| Outros programas | Cliente de linha de comandos, recetor de webhooks de demonstração | |
| Documentação | OpenAPI das suas rotas; AsyncAPI; README: instalação, modelo de dados, segurança, cliente, técnicas alternativas | OpenAPI das suas rotas; README: arquitetura, endpoints, testes |
| Testes | T01 a T18, T22 a T26 | T19 a T21; coleção Postman |
| Em conjunto | Esquema de dados (revisto pelos dois antes da primeira migração), esboço da grelha, `DECISOES.md`, `IA.md`, ensaio da demonstração | |

**Pontos de ligação entre as duas metades**, a combinar logo no primeiro dia:

- O serviço de reservas (Rodrigo) emite os eventos em `eventos/`, com os nomes que estão no README. Os webhooks só os escutam.
- A página Pedidos pendentes (Guilherme) usa `POST /reservas/:id/aprovar` e `/rejeitar` (Rodrigo).

**Cruzar conhecimento para a defesa individual:** cada um revê todos os pull requests do outro; na chamada diária, à vez, um explica ao outro, sem olhar para as notas, o percurso de um pedido da sua área (do clique no browser até à linha na base de dados e de volta). O Rodrigo explica WebSockets ao Guilherme no início, porque já os usou no TP2.

**Se entrar um terceiro elemento:** fica com o cliente de linha de comandos, a coleção Postman, a OpenAPI completa e a gestão de utilizadores (backend e frontend). O Rodrigo passa a fazer também o opcional da identidade externa, se houver tempo.

### Responsáveis por endpoint

| Método | Caminho | Responsável |
| --- | --- | --- |
| POST | /auth/registo | Rodrigo |
| POST | /auth/login | Rodrigo |
| GET | /auth/eu | Rodrigo |
| GET | /recursos | Guilherme |
| GET | /recursos/:id | Guilherme |
| GET | /recursos/:id/ocupacao | Rodrigo |
| POST | /recursos | Guilherme |
| PATCH | /recursos/:id | Guilherme |
| DELETE | /recursos/:id | Guilherme |
| GET | /reservas | Rodrigo |
| GET | /reservas/:id | Rodrigo |
| POST | /reservas | Rodrigo |
| POST | /reservas/:id/cancelar | Rodrigo |
| POST | /reservas/:id/aprovar | Rodrigo |
| POST | /reservas/:id/rejeitar | Rodrigo |
| GET | /utilizadores | Rodrigo |
| PATCH | /utilizadores/:id/papel | Rodrigo |
| GET, POST | /webhooks | Rodrigo |
| DELETE | /webhooks/:id | Rodrigo |
| POST | /webhooks/:id/teste | Rodrigo |
| GET | /webhooks/:id/entregas | Rodrigo |
| GET | /saude | Guilherme |

### Responsáveis por página

| Rota | Página | Responsável |
| --- | --- | --- |
| `/` | Catálogo | Guilherme |
| `/recursos/:id` | Detalhe e grelha | Rodrigo |
| `/recursos/:id` (modal) | Nova reserva | Rodrigo |
| `/entrar`, `/registo` | Login e registo | Rodrigo |
| `/as-minhas-reservas` | As minhas reservas | Rodrigo |
| `/admin/pedidos` | Pedidos pendentes | Guilherme |
| `/admin/recursos` | Gestão de recursos | Guilherme |
| `/admin/utilizadores` | Utilizadores | Rodrigo |
| `*` | Página não encontrada | Guilherme |

A página `/admin/webhooks` foi cortada por causa do prazo; essas operações demonstram-se pelo Swagger UI e pela coleção Postman.

## Plano dia a dia

A meta é entregar a 29 de dezembro de 2026, até às 23:59, um dia antes do prazo oficial: são 6 dias de trabalho efetivo, com o Natal pelo meio. Para o dia 29 caber, o README e a OpenAPI escrevem-se à medida que cada parte fica feita, e não no fim. Cada dia acaba com tudo integrado em `main` e uma chamada de 15 minutos para cada um mostrar ao outro o que fez.

### Revisão a 26 de dezembro

A parte do Rodrigo ficou pronta mais cedo e os WebSockets, que são obrigatórios, ainda não tinham começado. Por isso o Rodrigo fica com a aprovação, os eventos e os WebSockets, e o Guilherme concentra-se no painel do técnico. À noite, com os WebSockets prontos, o Rodrigo ficou também com os webhooks, o recetor e o T25. **Esta tabela substitui as tarefas dos dias 26, 27 e 28 mais abaixo.**

| Até quando | Rodrigo | Guilherme |
| --- | --- | --- |
| Sábado, 26 | Aprovar e rejeitar (R8), eventos internos, T22 e T23 | Acabar a Gestão de recursos e fechar o pull request #33 |
| Domingo, 27, à tarde | Servidor WebSocket e T24; `useWebSocket`; grelha ao vivo e notificação da decisão; webhooks: subscrições, assinatura HMAC, três tentativas, anfitriões permitidos, registo de entregas | Página Pedidos pendentes |
| Domingo, 27, à noite | OpenAPI de aprovar e rejeitar; README: instalação, modelo de dados, segurança, cliente; recetor de webhooks | Coleção Postman |
| Segunda, 28, até às 18:00 | T25; AsyncAPI; OpenAPI dos webhooks | README: arquitetura, endpoints, testes; rever os webhooks |

- **Segunda, 28, às 18:00:** param as funcionalidades. Depois disso só há correções.
- **Segunda à noite:** cada um instala num clone limpo, só com o README, e ensaiam a demonstração.

### Cortes por causa do prazo

| O que sai ou fica mais simples | Em vez disso | No README |
| --- | --- | --- |
| Tabela RegistoAuditoria | Login falhado e decisões do ADMIN ficam no log do servidor, sem dados sensíveis | Limitação declarada |
| Página `/admin/webhooks` | As operações existem na API e demonstram-se pelo Swagger UI e pela coleção Postman | Indicado na lista de páginas |
| Restrição `EXCLUDE` no PostgreSQL, identidade externa no cliente, GitHub Actions | Ficam de fora | Trabalho futuro |
| Relatório HTML do Newman | Coleção Postman exportada e capturas de ecrã | Evidências |
| Esboços de três páginas | Só o esboço da grelha | — |

Tudo o que o enunciado exige mantém-se: REST, WebSockets, webhooks, Prisma, autenticação, autorização, validação, testes, cliente independente, OpenAPI e README.

### Segunda, 21 de dezembro (à noite)

- [x] Ambos: ler este plano e combinar as horas de trabalho de cada dia
- [x] Ambos: perguntar ao professor a hora-limite de entrega e a data da defesa
- [x] Rodrigo: criar o repositório `reservalab`, convidar o Guilherme, proteger `main`, `.gitignore`, `.nvmrc`, `.env.example`, README inicial e `docs/PLANO.md`
- [x] Guilherme: GitHub Projects e Issues para cada tarefa abaixo, com responsável
- [x] Ambos: Node 24, WSL 2 e Docker Desktop instalados (testar com `docker run hello-world`); clonar e abrir o projeto

### Terça, 22 de dezembro — Fundações

- [x] Ambos (manhã, 1 h): rever juntos as tabelas do modelo de dados e fechar o esquema
- [x] Rodrigo: `docker-compose.yml`, `schema.prisma`, primeira migração, `seed.js`
- [x] Rodrigo: esqueleto do backend (`app.js`, `servidor.js`, variáveis de ambiente, `ErroApp`, middleware de erros, `helmet`, limite de 10 kB, `/api/v1`)
- [x] Guilherme: Vite + React Router, `tema.css`, `Layout`, `BarraTopo`, `api.js`, componentes base e os três estados de ecrã
- [x] Guilherme: ESLint + Prettier; `GET /saude`; esboço da grelha
- [x] Ambos: primeiro teste com `node:test` e `supertest` a passar

### Quarta, 23 de dezembro — Identidade e catálogo

- [x] Rodrigo: registo, login, `/auth/eu`; `exigirAutenticacao`, `exigirPapel`; rate limiting do login
- [x] Rodrigo: páginas Entrar e Registo, `SessaoContexto`, `RotaProtegida`; testes T01 a T08
- [x] Guilherme: CRUD de recursos com paginação, pesquisa e filtro (R5, R9); testes T19 a T21
- [x] Guilherme: páginas Catálogo e Gestão de recursos; OpenAPI destas rotas e Swagger UI

### Quinta e sexta, 24 e 25 de dezembro — Natal

- [ ] Dia 24 de manhã, só se houver atrasos: acabar o que ficou por fazer de 22 e 23
- [ ] Resto do dia 24 e dia 25: folga

### Sábado, 26 de dezembro — Reservas

- [x] Rodrigo: serviço de reservas com R1 a R4, R6 e transação Serializable; cancelar (R7); listar e detalhe com filtro por dono (R11); `GET /recursos/:id/ocupacao` (R10)
- [x] Rodrigo: testes T09, T12 a T18
- [x] Guilherme: aprovar e rejeitar (R8), reutilizando a verificação de sobreposição; emissor de eventos internos (feito conforme a revisão de 26 de dezembro)
- [x] Guilherme: servidor WebSocket (salas por recurso, autenticação na primeira mensagem, ping/pong); testes T22 a T24 (feito conforme a revisão de 26 de dezembro)

### Domingo, 27 de dezembro — Interface das reservas e webhooks

- [x] Rodrigo: grelha semanal, formulário de reserva, As minhas reservas; ligar a grelha ao WebSocket
- [x] Guilherme: hook `useWebSocket`, notificação de `reserva.decidida`, páginas Pedidos pendentes e Detalhe do recurso (feito conforme a revisão de 26 de dezembro)
- [x] Rodrigo: webhooks no backend (subscrições, HMAC, três tentativas, lista de anfitriões permitidos, registo de entregas)

### Segunda, 28 de dezembro — Cliente e documentação

- [x] Rodrigo: cliente de linha de comandos completo, com README próprio e teste T26; endpoint de mudar papel (T10)
- [x] Rodrigo: recetor de webhooks; teste T25; AsyncAPI
- [x] Guilherme: coleção Postman com os fluxos da demonstração
- [x] Ambos (noite): OpenAPI completo e revisto; secções do README quase fechadas (fechado a 30 de dezembro)

### Terça, 29 de dezembro — Qualidade e entrega

- [x] Ambos (manhã): gravar o vídeo da demonstração (não vai para o repositório) (feito a 30 de dezembro)
- [ ] Ambos (manhã): revisão cruzada de segurança (IDOR, papel no corpo, token alterado, corpos enormes, mensagens WebSocket inválidas); `npm audit`; T11
- [x] Ambos (tarde): evidências em `docs/evidencias/` (saída de `npm test`, capturas da grelha ao vivo, do recetor e do cliente) (fechado a 30 de dezembro)
- [x] Ambos (tarde): limitações, declaração de IA e distribuição do trabalho no README (fechado a 30 de dezembro)
- [ ] Rodrigo: confirmar que os professores aceitaram o convite para o repositório (os convites expiram ao fim de 7 dias)
- [ ] Ambos: tag `v1.0` e submeter até às 23:59

### Quarta, 30 de dezembro — Margem

- [ ] Só se algo falhou no dia 29: corrigir e submeter antes da hora-limite

### Depois da entrega — Defesa a 4 de janeiro

- [ ] 31 de dezembro e 1 de janeiro: folga
- [ ] 2 de janeiro: cada um estuda a parte do outro, com o código aberto
- [ ] 3 de janeiro: simulação da defesa, cada um sobre a parte do outro, com pequenas alterações ao código em direto

### Se o plano atrasar

Cortar por esta ordem, sem tocar no que o enunciado exige: notificação de `reserva.decidida` no frontend (fica só no cliente `ouvir`), página Detalhe do recurso separada da grelha, registo de entregas de webhooks, teste de concorrência T15 (fica a transação, sem o teste). Cada corte vai para as limitações do README.

Se a 28 à noite faltar algum requisito obrigatório, a meta passa para o dia 30: mais vale usar a margem do que entregar incompleto.

## Casos de teste obrigatórios

**Autenticação (Rodrigo)**

- [x] T01 Registo válido devolve 201 sem `passwordHash`
- [x] T02 Registo com email já usado (com maiúsculas diferentes) devolve 409
- [x] T03 Registo com palavra-passe curta devolve 400 com o campo em `detalhes`
- [x] T04 Registo com `papel: "ADMIN"` no corpo cria ESTUDANTE
- [x] T05 Login com email inexistente e com palavra-passe errada dão a mesma resposta 401
- [x] T06 Sexta tentativa de login no mesmo minuto devolve 429

**Autorização (Rodrigo e Guilherme)**

- [x] T07 Pedido sem token a rota protegida devolve 401; token adulterado ou expirado devolve 401
- [x] T08 ESTUDANTE em `POST /recursos` e em `POST /reservas/:id/aprovar` devolve 403
- [x] T09 ESTUDANTE a ver ou cancelar reserva de outro devolve 404
- [x] T10 Depois de um utilizador ser desativado (`ativo = false`, alterado pelo teste diretamente na base de dados), o token antigo deixa de funcionar
- [x] T11 A grelha pública não contém nomes nem emails

**Reservas (Rodrigo)**

- [x] T12 Reserva válida devolve 201 com o estado certo (R6: PENDENTE ou APROVADA)
- [x] T13 R1: fim antes do início, duração fora de 30 min a 4 h, fora de blocos de 30 min, no passado, a mais de 30 dias, fora das 08:00–23:00
- [x] T14 R2: sobreposição devolve 409; reserva que começa exatamente quando outra acaba é aceite; reserva CANCELADA não bloqueia
- [x] T15 R2 em concorrência: dois pedidos simultâneos para o mesmo bloco, só um é criado
- [x] T16 R3: terceira reserva ativa de um ESTUDANTE devolve 422
- [x] T17 R4: mais pessoas do que a capacidade devolve 422
- [x] T18 R7: cancelar a menos de 1 h devolve 422; cancelar reserva já cancelada devolve 422

**Recursos, aprovação e eventos (Guilherme)**

- [x] T19 CRUD de recursos pelo ADMIN; nome duplicado devolve 409
- [x] T20 R5: reservar recurso inativo devolve 422
- [x] T21 R9: apagar recurso com reservas futuras devolve 409
- [x] T22 R8: aprovar reserva que já não é PENDENTE devolve 422; rejeitar sem motivo devolve 400
- [x] T23 R8: aprovar quando entretanto surgiu conflito devolve 409
- [x] T24 WebSockets: subscritor recebe `ocupacao.atualizada`; o dono recebe `reserva.decidida`; mensagem inválida recebe `erro` sem fechar a ligação
- [x] T25 Webhooks: assinatura HMAC confere; três tentativas com recetor em erro; URL fora da lista permitida devolve 400

**Cliente (Rodrigo)**

- [x] T26 Fluxo do cliente (login, reservar, disponibilidade) com uma API a fingir; mensagem certa com a API desligada

## Repositório e fluxo Git

Repositório privado no GitHub (`reservalab`), com os dois como colaboradores e o professor convidado no fim.

- `main` protegido: sem `push` direto; merge só por pull request com 1 aprovação e testes a passar.
- Um ramo por tarefa: `feat/reservas-criar`, `feat/ws-grelha`, `fix/login-429`, `docs/readme-instalacao`.
- Commits pequenos, em português, no formato `tipo(área): descrição`, por exemplo `feat(reservas): verificar sobreposição dentro de transação`. O histórico é avaliado.
- GitHub Issues para cada tarefa do plano, com responsável e etiqueta da fase; GitHub Projects com colunas Por fazer, Em curso, Em revisão, Feito.
- Integração frequente: nenhum ramo vive mais de 3 dias sem ir para `main`.
- Opcional mas útil: GitHub Actions a correr ESLint e `npm test` em cada pull request.

**Modelo de pull request** (`.github/pull_request_template.md`): o que muda; como testar; regras ou decisões envolvidas; lista de verificação com “testes incluídos”, “comentários do porquê nas partes não óbvias”, “OpenAPI ou AsyncAPI atualizado”, “DECISOES.md atualizado se houve decisão” e “o revisor consegue explicar este código”.

A revisão é a principal preparação para a defesa: quem revê só aprova quando conseguir explicar o código por palavras suas. Dúvidas ficam como comentários no pull request.

## Docker e trabalho em equipa

Só o PostgreSQL corre em Docker. A API, o frontend, o cliente e o recetor de webhooks correm diretamente com Node.js (`npm run dev`): o recarregamento automático fica rápido em Windows e a depuração é mais simples. Um Dockerfile para a API fica como extra, só se sobrar tempo.

Cada um tem o seu próprio contentor e os seus próprios dados. Não há uma base de dados partilhada: o que se partilha pelo Git é a receita para a criar.

| Partilhado pelo Git | Só no computador de cada um |
| --- | --- |
| `docker-compose.yml` (imagem, porta, volume e o script que cria `reservalab_teste`) | O contentor e os dados guardados no volume |
| `prisma/schema.prisma` e a pasta `prisma/migrations/` | O ficheiro `.env`, copiado de `.env.example` |
| `prisma/seed.js` com os dados de demonstração | Reservas e utilizadores criados em testes manuais |

Rotina depois de cada `git pull`:

1. `docker compose up -d`, se o contentor não estiver a correr.
2. `npx prisma migrate dev` para aplicar as migrações novas que o colega criou.
3. `npm run seed` se o seed mudou, ou `npx prisma migrate reset` para recomeçar do zero (apaga os dados locais e volta a correr o seed).

Regras para não haver conflitos:

- O `schema.prisma` só se altera num ramo próprio, avisando o colega. A migração (`npx prisma migrate dev --name <descricao>`) vai no mesmo commit que a alteração ao esquema.
- Nunca se edita uma migração que já está em `main`; corrige-se com uma migração nova.
- Se os dois criarem migrações ao mesmo tempo, quem faz merge em segundo apaga a sua migração local, atualiza o ramo e gera-a outra vez.
- Nada pode depender de dados criados à mão: o que for preciso para testar ou demonstrar vai para o seed.
- A porta do PostgreSQL vem do `.env` (`POSTGRES_PORT`, 5432 por omissão), para quem já tiver outro PostgreSQL instalado poder usar outra.
- Na demonstração conta a base de dados do computador que apresenta, preparada antes com `npx prisma migrate reset`.

## Comentários, decisões e utilização de IA

### Onde ficam as explicações: nos dois sítios

Usem as duas coisas, cada uma para o seu fim:

| Onde | O que lá fica | Exemplo |
| --- | --- | --- |
| Comentários no código | O porquê de uma linha ou função concreta: regra que aplica (R2), caso-limite, armadilha evitada | Na verificação de sobreposição: porque se usa `<` e não `<=`, e porque está dentro de uma transação |
| Cabeçalho de cada ficheiro | 2 a 4 linhas: responsabilidade do ficheiro e com que outros fala | `servicos/reservas.js`: regras R1 a R8, emite eventos para WebSockets e webhooks |
| JSDoc nas funções dos serviços | Parâmetros, valor devolvido, erros lançados | `@throws ErroApp 409 CONFLITO_HORARIO` |
| `docs/DECISOES.md` | Decisões que atravessam o projeto, com alternativas rejeitadas | JWT em `sessionStorage`; ações em vez de `PATCH` do estado; `ws` em vez de Socket.IO; transação Serializable |
| `docs/IA.md` | Registo de cada utilização de IA | Base da declaração obrigatória no README |

Regra dos comentários: explicar o **porquê**, não repetir o **quê**. “Incrementa o contador” não ajuda; “conta só reservas futuras porque as passadas já não ocupam a quota (R3)” ajuda na defesa.

Cada entrada de `docs/DECISOES.md` tem: número e título, data, autor e revisor, contexto (o problema), decisão, alternativas consideradas e porque foram rejeitadas, consequências e limitações.

### Regras de utilização de IA do grupo

- Até 23 de dezembro, a IA não escrevia código do projeto. A partir de 24 de dezembro pode gerar código, sempre declarado em `docs/IA.md`, e só entra depois de lido, testado e compreendido pelos dois.
- A ajuda de IA é mencionada na descrição do pull request.
- Cada utilização relevante fica em `docs/IA.md`: data, quem, ferramenta, finalidade, o que foi aproveitado. No fim, a declaração do README resume esse registo.
- Este plano foi preparado com ajuda do Claude e isso também entra na declaração.

## Guião da demonstração (cerca de 10 minutos)

1. `docker compose up`, migrações, seed, arrancar API e frontend (seguindo o README).
2. Visitante vê o catálogo e a grelha sem nomes.
3. Estudante entra, reserva uma sala que exige aprovação; noutro browser, a grelha atualiza-se ao vivo.
4. Estudante tenta reservar um horário sobreposto: erro 409 bem apresentado.
5. ADMIN aprova o pedido: o estudante recebe a notificação e o recetor de webhooks escreve o evento com assinatura válida.
6. Estudante tenta abrir uma página de ADMIN e chamar a API de ADMIN: 403.
7. Cliente de linha de comandos: `login`, `disponibilidade`, `reservar`, `ouvir`; desligar a API e mostrar a mensagem de indisponibilidade.
8. `npm test` e coleção Postman.

## Lista de verificação do enunciado

- [x] Interface Web com páginas, componentes reutilizáveis, estados de carregamento, sucesso, vazio e erro, e validação nos formulários
- [x] API REST consistente, com erros previsíveis e sem informação interna
- [x] WebSockets e webhooks com justificação funcional, demonstrados
- [x] API pública documentada (OpenAPI + AsyncAPI), com base URL, portas, autenticação e credenciais de demonstração
- [x] Persistência com Prisma; dados mantêm-se depois de reiniciar; migrações e seed documentados
- [x] Autenticação; autorização por papel e por propriedade no backend; nada de dados sensíveis nas respostas
- [x] Validação no backend; medidas de segurança da UC aplicadas; logs sem segredos
- [x] Testes de sucesso, erro, autenticação, autorização e do cliente, com passos de reprodução e evidências
- [x] Cliente independente com consulta, alteração, tratamento de erros e README próprio
- [x] Execução local só com o README; configuração por variáveis de ambiente; `.env.example` sem segredos
- [x] README com problema, funcionalidades, utilizadores, arquitetura, tecnologias e versões, instalação, endpoints, modelo de dados, segurança, testes, membros e distribuição do trabalho
- [ ] Histórico Git com contribuições equilibradas dos dois
- [x] Declaração de utilização de IA
- [x] Autorização do grupo de dois referida no README
