# Registo de decisões técnicas

Decisões que atravessam o projeto, com o contexto, as alternativas consideradas e as consequências. As decisões sobre uma linha ou função concreta ficam em comentários no código; as que afetam várias partes ficam aqui.

As entradas D01 a D17 foram propostas no planeamento de 21 de dezembro de 2026, com apoio de IA (ver [`IA.md`](IA.md)). Ficam com o estado **Proposta** até os dois membros as reverem e concordarem; passam então a **Aceite**. Uma decisão que mude mais tarde não se apaga: marca-se como **Substituída por Dxx** e escreve-se uma nova entrada.

## Índice

| N.º | Decisão | Estado |
| --- | --- | --- |
| D01 | Tema: reservas de salas e equipamentos (ReservaLab) | Proposta |
| D02 | Backend em rotas, serviços e eventos internos | Proposta |
| D03 | Node.js, Express 5, Prisma e PostgreSQL | Proposta |
| D04 | Docker só para o PostgreSQL | Proposta |
| D05 | Transições de estado como ações, não como `PATCH` do estado | Proposta |
| D06 | Sobreposição de horários verificada numa transação `Serializable` | Proposta |
| D07 | JWT no cabeçalho `Authorization`, guardado em `sessionStorage` | Proposta |
| D08 | Papel do utilizador lido da base de dados em cada pedido | Proposta |
| D09 | 404 em vez de 403 para reservas de outros utilizadores | Proposta |
| D10 | WebSockets com a biblioteca `ws`, só para notificar | Proposta |
| D11 | Webhooks assinados com HMAC e novas tentativas em memória | Proposta |
| D12 | Validação com Zod, a ignorar campos a mais | Proposta |
| D13 | Datas em UTC na base de dados e na API | Proposta |
| D14 | Reservas e recursos não se apagam: mudam de estado | Proposta |
| D15 | Cliente de linha de comandos em Node.js sem framework | Proposta |
| D16 | CSS próprio com variáveis, sem biblioteca de componentes | Proposta |
| D17 | Cortes de âmbito por causa do prazo | Proposta |

---

## D01 — Tema: reservas de salas e equipamentos (ReservaLab)

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** O enunciado pede um domínio coerente em que as técnicas alternativas de comunicação tenham justificação funcional e não sejam uma demonstração isolada. Não pede o maior número de funcionalidades.

**Decisão.** Sistema de reservas de salas e equipamentos da escola, com três papéis (ESTUDANTE, DOCENTE, ADMIN), aprovação de pedidos, grelha de ocupação ao vivo e notificação de sistemas externos.

**Alternativas.**
- Encomendas de cantina com painel da cozinha: demasiado parecido com o exemplo das aulas.
- Helpdesk de tickets: é o exemplo usado no material de apoio ao teste.
- Continuar o domínio dos livros dos TP: regras de negócio fracas e pouco motivo para tempo real.

**Consequências.** A regra de não sobreposição dá uma regra de negócio forte e testes interessantes (D06). Os WebSockets justificam-se pela grelha partilhada e os webhooks por sistemas externos (calendário da escola, bot do curso).

---

## D02 — Backend em rotas, serviços e eventos internos

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** O código tem de ser compreendido pelos dois e cada um tem de explicar o percurso de um pedido. Os WebSockets e os webhooks reagem às mesmas alterações.

**Decisão.** Três camadas: rotas (método, caminho, middlewares), serviços (regras de negócio e Prisma) e eventos internos. Depois de uma transação confirmada, o serviço emite um evento (`reserva.aprovada`, por exemplo); os módulos de WebSockets e de webhooks escutam-no.

**Alternativas.**
- Controladores e repositórios separados: mais ficheiros e mais indireção sem ganho num projeto deste tamanho.
- O serviço chamar diretamente os WebSockets e os webhooks: acopla as regras de negócio aos mecanismos de entrega e torna os testes mais difíceis.

**Consequências.** As regras ficam num único sítio. Cada mecanismo de notificação testa-se em separado. Os eventos só saem depois do commit, para nunca anunciar uma alteração que foi desfeita.

---

## D03 — Node.js, Express 5, Prisma e PostgreSQL

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** O prazo é curto (entrega a 30 de dezembro) e o enunciado exige ORM e persistência.

**Decisão.** Node.js 24 LTS, Express 5, Prisma 6 com PostgreSQL 16, React com Vite no frontend. É a pilha usada ao longo dos trabalhos práticos da unidade curricular.

**Alternativas.**
- Outra linguagem ou framework (NestJS, Spring): curva de aprendizagem incompatível com o prazo.
- Prisma 7: mais recente, mas muda a configuração e a forma de criar o cliente, sem vantagem para este projeto.
- SQLite: mais simples de instalar, mas comporta-se de forma diferente do PostgreSQL em concorrência e em tipos de data, e o PostgreSQL já foi usado no TP3.

**Consequências.** O Express 5 trata os erros de funções `async` sem código extra. As migrações do Prisma ficam versionadas no Git.

---

## D04 — Docker só para o PostgreSQL

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** Os dois membros e o docente têm de conseguir arrancar a base de dados da mesma forma. O desenvolvimento é feito em Windows.

**Decisão.** O `docker-compose.yml` arranca só o PostgreSQL (com a base de teste criada por um script de inicialização). A API, o frontend, o recetor de webhooks e o cliente correm diretamente com Node.js. Cada membro tem o seu próprio contentor; o que se partilha pelo Git é o esquema, as migrações e o seed.

**Alternativas.**
- Tudo em Docker: o recarregamento automático do Vite e do Node fica lento ou falha em Windows com o código montado no contentor, e há mais configuração para manter.
- PostgreSQL instalado à mão: versões diferentes entre computadores e mais passos no README.

**Consequências.** A base de dados arranca com `docker compose up -d`. Um Dockerfile para a API fica como extra, se houver tempo.

---

## D05 — Transições de estado como ações, não como `PATCH` do estado

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** Uma reserva passa por PENDENTE, APROVADA, REJEITADA e CANCELADA, e cada mudança tem permissões e regras diferentes.

**Decisão.** Endpoints próprios para cada transição: `POST /reservas/:id/aprovar`, `/rejeitar` e `/cancelar`. Não existe forma de o cliente enviar o estado.

**Alternativas.**
- `PATCH /reservas/:id` com `{ "estado": "APROVADA" }`: o cliente escolheria o estado, o que abre a porta a *mass assignment* (um estudante a aprovar a própria reserva) e mistura regras diferentes no mesmo endpoint.

**Consequências.** Cada ação tem a sua validação, as suas permissões e o seu teste. A API deixa de ser REST "puro" em CRUD, o que fica explicado na documentação OpenAPI.

---

## D06 — Sobreposição de horários verificada numa transação `Serializable`

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** A regra R2 impede duas reservas ativas sobrepostas no mesmo recurso. Dois pedidos simultâneos podem passar ambos a verificação "não há conflito" se esta for feita fora de uma transação.

**Decisão.** A verificação de sobreposição e a inserção correm na mesma transação Prisma com isolamento `Serializable`. Se o PostgreSQL abortar uma das transações por conflito, a API repete-a até 5 vezes, com uma espera ao acaso até 100 ms. Se não conseguir, responde 409 `CONFLITO_HORARIO`. A condição de sobreposição é `novo.inicio < existente.fim` e `novo.fim > existente.inicio`, o que permite reservas encostadas (uma acaba às 10:00 e a outra começa às 10:00). A aprovação (R8) volta a usar a mesma verificação.

**Alternativas.**
- Verificar sem transação: falha em concorrência.
- `SELECT ... FOR UPDATE`: não bloqueia linhas que ainda não existem, que é precisamente o caso de duas inserções novas.
- Restrição `EXCLUDE USING gist` no PostgreSQL: a mais robusta, mas exige SQL manual numa migração; cortada por causa do prazo (D17).

**Consequências.** Há um teste (T15) que dispara dois pedidos em simultâneo e confirma que só um é criado. A repetição é precisa porque o PostgreSQL às vezes aborta pedidos para salas diferentes, que não têm conflito nenhum.

---

## D07 — JWT no cabeçalho `Authorization`, guardado em `sessionStorage`

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** A autenticação tem de servir o frontend e o cliente de linha de comandos da mesma forma.

**Decisão.** `POST /auth/login` devolve um JWT (HS256, válido 30 minutos, só com o id do utilizador). O cliente envia-o em `Authorization: Bearer <token>`. No frontend fica em `sessionStorage`; no cliente de linha de comandos, num ficheiro só legível pelo utilizador. Não há refresh tokens: depois de expirar, faz-se login outra vez.

**Alternativas.**
- Cookie `httpOnly`: protege melhor contra XSS, mas exige proteção CSRF e não serve ao cliente de linha de comandos sem tratamento à parte.
- `localStorage`: sobrevive ao fecho do separador, o que aumenta o tempo de exposição se o token for roubado.

**Consequências.** O risco de XSS é mitigado porque o React escapa o conteúdo e não se usa `dangerouslySetInnerHTML`. A falta de refresh tokens é uma limitação declarada no README.

---

## D08 — Papel do utilizador lido da base de dados em cada pedido

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** O enunciado proíbe confiar em papéis ou identificadores enviados pelo cliente. O papel de alguém pode mudar, ou a conta pode ser desativada, com a sessão ainda aberta.

**Decisão.** O middleware `exigirAutenticacao` valida o token e vai buscar o utilizador à base de dados. O papel e o estado `ativo` usados na autorização vêm sempre daí, nunca do token nem do pedido.

**Alternativas.**
- Papel dentro do JWT: evita uma consulta por pedido, mas a mudança de papel ou a desativação só teria efeito quando o token expirasse.

**Consequências.** Uma consulta extra por pedido, irrelevante neste volume. Desativar um utilizador invalida logo o seu token (teste T10).

---

## D09 — 404 em vez de 403 para reservas de outros utilizadores

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** Um estudante que pede `GET /reservas/15` de outra pessoa não deve ver os dados. Um 403 confirmaria que a reserva 15 existe.

**Decisão.** As consultas de reservas filtram por dono no serviço (`where: { id, utilizadorId }`). Se não houver resultado, a resposta é 404 `NAO_ENCONTRADO`, quer a reserva não exista, quer seja de outra pessoa. O ADMIN vê todas.

**Alternativas.**
- Responder 403: mais explícito, mas revela a existência do recurso (enumeração por IDOR).

**Consequências.** Proteção contra IDOR testada em T09. As rotas de ADMIN continuam a responder 403 a quem não é ADMIN, porque aí a existência da rota não é segredo.

---

## D10 — WebSockets com a biblioteca `ws`, só para notificar

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** Quem está a ver a grelha de um recurso deve ver a ocupação mudar no momento, e o estudante deve saber logo quando o pedido é decidido.

**Decisão.** Servidor WebSocket com a biblioteca `ws` em `/ws`, no mesmo servidor HTTP do Express. O cliente subscreve salas por recurso. O token, quando existe, vai na primeira mensagem (`autenticar`) e não no URL. O WebSocket só envia notificações; todas as alterações continuam a ser feitas por REST.

**Alternativas.**
- Socket.IO: protocolo próprio, o que obriga o cliente de linha de comandos a usar a mesma biblioteca e esconde o funcionamento do WebSocket.
- Polling: atraso e pedidos inúteis quando nada muda.
- Server-Sent Events: só servidor para cliente; a subscrição e anulação de salas exigiria pedidos REST à parte.

**Consequências.** As regras e as permissões ficam só no REST. O frontend volta a ligar-se com espera crescente e volta a pedir a ocupação por REST depois de uma queda, porque pode ter perdido eventos.

---

## D11 — Webhooks assinados com HMAC e novas tentativas em memória

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** O enunciado exige uma alternativa de comunicação assíncrona. Sistemas externos querem ser avisados de mudanças sem fazer polling.

**Decisão.** Webhooks enviados depois do commit, sem atrasar a resposta ao utilizador. Cada entrega leva o cabeçalho `X-ReservaLab-Assinatura` (HMAC-SHA256 do corpo com o segredo da subscrição) e um id de entrega para idempotência. Até 3 tentativas, com esperas de 1 s e de 5 s entre elas e limite de 5 s cada, registadas em `WebhookEntrega`. Só são aceites URLs de anfitriões em `WEBHOOK_ANFITRIOES_PERMITIDOS` (proteção SSRF), e não se seguem redirecionamentos.

**Alternativas.**
- Biblioteca de filas (BullMQ, por exemplo): trata das repetições por nós, mas obriga a instalar o Redis.
- Fila persistente (por exemplo, uma tabela de trabalhos ou Redis): sobrevive a reinícios, mas é demasiado para o prazo.
- Sem assinatura: o recetor não conseguiria confirmar a origem.

**Consequências.** As tentativas pendentes perdem-se se a API reiniciar; é uma limitação declarada no README. O segredo fica legível na base de dados, porque é preciso para assinar cada envio.

---

## D12 — Validação com Zod, a ignorar campos a mais

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** Todos os dados recebidos têm de ser validados no backend (formato, obrigatoriedade, limites). Campos inesperados, como `papel` no registo, não podem passar.

**Decisão.** Um esquema Zod por corpo e query, aplicado por um middleware de validação; o `:id` do endereço é verificado por `validarId`. Os campos não previstos são deitados fora: a rota só usa `req.dadosValidados`, nunca `req.body`. Os erros devolvem o caminho de cada campo em `detalhes`. As regras que dependem da base de dados (sobreposição, limites por papel) ficam nos serviços.

**Alternativas.**
- Zod em modo estrito, que recusa o pedido com 400: também seguro, mas um cliente que envie um campo a mais deixava de funcionar sem necessidade. Foi a ideia inicial.
- `express-validator` ou Joi: equivalentes, mas o Zod dá mensagens por campo diretamente.
- Validação manual em cada rota: repetitiva e fácil de esquecer.

**Consequências.** Proteção contra *mass assignment* também na entrada, além das ações de D05.

---

## D13 — Datas em UTC na base de dados e na API

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** As reservas têm início e fim, e Portugal muda de hora duas vezes por ano.

**Decisão.** A base de dados e a API usam sempre UTC em ISO 8601 (`2027-01-15T14:00:00Z`). O frontend e o cliente convertem para a hora de Lisboa ao mostrar e para UTC ao enviar. As regras de horário (08:00 às 23:00, blocos de 30 minutos) são avaliadas na hora de Lisboa, no serviço.

**Alternativas.**
- Guardar em hora local: ambíguo na mudança de hora e dependente da configuração do servidor.

**Consequências.** Testes de R1 com datas perto da mudança de hora, se houver tempo.

---

## D14 — Reservas e recursos não se apagam: mudam de estado

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** É preciso manter o histórico de reservas, e um recurso com reservas futuras não pode desaparecer.

**Decisão.** Uma reserva cancelada ou rejeitada fica guardada com o estado, a data e quem decidiu. Um recurso desativa-se (`ativo = false`); só se apaga se não tiver nenhuma reserva associada (R9). As relações usam `onDelete: Restrict`.

**Alternativas.**
- Apagar em cascata: perde o histórico e quebra a rastreabilidade.

**Consequências.** As listagens filtram por estado e por `ativo`.

---

## D15 — Cliente de linha de comandos em Node.js sem framework

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** O enunciado exige um programa cliente autónomo que consuma a API, sem reutilizar componentes do frontend.

**Decisão.** Ferramenta `reservalab` em Node.js, na pasta `cliente/`, com `package.json` e README próprios. Argumentos lidos com `parseArgs` de `node:util`, pedidos com `fetch` nativo e o `WebSocket` que já vem com o Node. Configuração por `RESERVALAB_API_URL` e `RESERVALAB_WS_URL`.

**Alternativas.**
- Python: provaria a independência da linguagem, mas obriga a mais um ambiente instalado.
- `commander` ou `yargs`: mais funcionalidades do que o necessário.

**Consequências.** Quase sem dependências e fácil de explicar. Erros traduzidos em mensagens claras e códigos de saída (API indisponível, 401, 403, 409, 422).

---

## D16 — CSS próprio com variáveis, sem biblioteca de componentes

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** O enunciado pede páginas e componentes reutilizáveis, e os dois têm de conseguir explicar a interface.

**Decisão.** Componentes React próprios (`Botao`, `Modal`, `Tabela`, `GrelhaSemanal`...), as cores em variáveis CSS num único ficheiro, `estilos/tema.css`, e um ficheiro CSS por componente ou página para o resto.

**Alternativas.**
- Tailwind, MUI ou Bootstrap: mais rápidos para algumas peças, mas acrescentam dependências e convenções que não fazem parte da matéria e são mais difíceis de justificar.

**Consequências.** Mais trabalho no primeiro dia (componentes base), compensado por um aspeto consistente.

---

## D17 — Cortes de âmbito por causa do prazo

- **Data:** 2026-12-21 · **Autor:** Rodrigo Silva · **Revisor:** Guilherme Caçador · **Estado:** Proposta

**Contexto.** A entrega é a 30 de dezembro de 2026, e a nossa meta é o dia 29, com 6 dias de trabalho efetivo.

**Decisão.** Ficam de fora: a tabela de auditoria (substituída pelo log do servidor), a página `/admin/webhooks` (as operações existem na API), a restrição `EXCLUDE` no PostgreSQL, a identidade externa no cliente, a integração contínua e o relatório HTML do Newman. Todos os requisitos obrigatórios do enunciado mantêm-se.

**Alternativas.**
- Manter tudo e arriscar não terminar os requisitos obrigatórios.

**Alteração a 2026-12-25.** A página `/admin/utilizadores` também estava cortada, mas houve tempo e voltou a entrar.

**Consequências.** Os cortes estão listados nas limitações do README. Se o plano atrasar, a ordem dos cortes seguintes está em [`PLANO.md`](PLANO.md).

---

## Modelo para novas decisões

```markdown
## Dxx — Título curto da decisão

- **Data:** AAAA-MM-DD · **Autor:** Nome · **Revisor:** Nome · **Estado:** Proposta | Aceite | Substituída por Dyy

**Contexto.** Que problema ou restrição obrigou a decidir.

**Decisão.** O que se decidiu, de forma concreta.

**Alternativas.**
- Alternativa: porque foi rejeitada.

**Consequências.** O que muda, que limitações ficam, que testes cobrem a decisão.
```
