# Registo de utilização de ferramentas de IA

O enunciado do Projeto Aplicado (secção 7) permite usar ferramentas de IA, desde que a utilização seja declarada: que ferramentas, para quê e que contributos relevantes deram. Este ficheiro é o registo detalhado. A declaração do [README](../README.md) resume-o na entrega.

## Regras do grupo

- A IA **não escreve código** do projeto. Pode explicar conceitos e mensagens de erro, rever código escrito por nós, sugerir correções por palavras e ajudar na lógica.
- Se uma sugestão da IA levar a uma alteração, é escrita por quem a vai defender e mencionada na descrição do pull request.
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
- **Código gerado pela IA:** não.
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

## Resumo para a declaração do README

Atualizar no fim, a partir das entradas acima.

| Ferramenta | Quem | Finalidades | Contributos relevantes |
| --- | --- | --- | --- |
| Claude (Anthropic) | Rodrigo Silva | Planeamento, explicação de conceitos, documentação | Tema, desenho da solução, protótipos visuais da interface, divisão do trabalho, plano diário, organização do Docker em equipa, estrutura da documentação e registo inicial das decisões técnicas. Não gerou código do projeto |
