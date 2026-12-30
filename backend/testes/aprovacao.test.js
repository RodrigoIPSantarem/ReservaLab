// Testa aprovar e rejeitar reservas e os eventos internos (T08, T22 e T23 do PLANO.md).
require("./ambiente");
const { test, before, beforeEach, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const { prisma, prepararTestes, terminarTestes, criarSessao } = require("./base");
const { emitir, escutar } = require("../src/eventos/emissor");
const { rejeitarForaDePrazo } = require("../src/servicos/reservas");

let api;
let ana, admin; // sessões: { utilizador, token }
let laboratorio;
let avisos = []; // os eventos que a API emitiu durante o teste

// Atalho para uma ação sobre uma reserva: agir(admin, 12, "aprovar")
const agir = (sessao, id, acao, corpo) =>
  api.post(`/api/v1/reservas/${id}/${acao}`).set("Authorization", `Bearer ${sessao.token}`).send(corpo);

// Uma reserva para depois de amanhã, das 10:00 às 12:00, escrita diretamente na base de dados.
function criarReserva(estado = "PENDENTE") {
  const inicio = new Date();
  inicio.setDate(inicio.getDate() + 2);
  inicio.setHours(10, 0, 0, 0);
  const fim = new Date(inicio);
  fim.setHours(12);
  return prisma.reserva.create({
    data: {
      recursoId: laboratorio.id,
      utilizadorId: ana.utilizador.id,
      inicio,
      fim,
      numPessoas: 4,
      finalidade: "Projeto",
      estado,
    },
  });
}

before(async () => {
  api = await prepararTestes();
  ana = await criarSessao("Ana", "ESTUDANTE");
  admin = await criarSessao("Admin", "ADMIN");
  laboratorio = await prisma.recurso.create({
    data: { nome: "Laboratório 3.02", tipo: "SALA", capacidade: 24, requerAprovacao: true },
  });
  for (const nome of ["reserva.criada", "reserva.aprovada", "reserva.rejeitada", "reserva.cancelada"]) {
    escutar(nome, (dados) => avisos.push({ nome, dados }));
  }
});

beforeEach(async () => {
  await prisma.reserva.deleteMany();
  avisos = [];
});

after(terminarTestes);

describe("Aprovar e rejeitar (R8)", () => {
  test("aprovar muda o estado e guarda quem decidiu", async () => {
    const { id } = await criarReserva();
    const res = await agir(admin, id, "aprovar");
    assert.equal(res.status, 200);
    assert.equal(res.body.estado, "APROVADA");
    assert.ok(res.body.decididoEm);

    const guardada = await prisma.reserva.findUnique({ where: { id } });
    assert.equal(guardada.decididoPorId, admin.utilizador.id);
  });

  test("rejeitar guarda o motivo e liberta o horário", async () => {
    const { id, inicio, fim } = await criarReserva();
    const res = await agir(admin, id, "rejeitar", { motivo: "Sala em manutenção" });
    assert.equal(res.status, 200);
    assert.equal(res.body.estado, "REJEITADA");
    assert.equal(res.body.motivoRejeicao, "Sala em manutenção");

    const ocupacao = await api
      .get(`/api/v1/recursos/${laboratorio.id}/ocupacao`)
      .query({ de: inicio.toISOString(), ate: fim.toISOString() });
    assert.deepEqual(ocupacao.body.dados, []);
  });

  test("T08 um estudante recebe 403 ao aprovar e ao rejeitar, mesmo a sua", async () => {
    const { id } = await criarReserva();
    assert.equal((await agir(ana, id, "aprovar")).status, 403);
    assert.equal((await agir(ana, id, "rejeitar", { motivo: "Não quero" })).status, 403);
  });

  test("T22 decidir uma reserva que já não está pendente devolve 422", async () => {
    for (const estado of ["APROVADA", "REJEITADA", "CANCELADA"]) {
      const { id } = await criarReserva(estado);
      const res = await agir(admin, id, "aprovar");
      assert.equal(res.status, 422, estado);
      assert.equal(res.body.erro.codigo, "ESTADO_INVALIDO");
    }
  });

  test("T22 rejeitar sem motivo devolve 400", async () => {
    const { id } = await criarReserva();
    const res = await agir(admin, id, "rejeitar", {});
    assert.equal(res.status, 400);
    assert.equal(res.body.erro.detalhes[0].campo, "motivo");
    // O PostgreSQL não guarda o carácter nulo: tem de dar 400 e não 500.
    assert.equal((await agir(admin, id, "rejeitar", { motivo: "abcdef\u0000" })).status, 400);
  });

  test("R12 um pedido cuja hora já passou não se aprova e é rejeitado sozinho", async () => {
    const passado = await criarReserva();
    const haUmaHora = new Date(Date.now() - 60 * 60 * 1000);
    await prisma.reserva.update({ where: { id: passado.id }, data: { inicio: haUmaHora } });
    const futuro = await criarReserva();

    const res = await agir(admin, passado.id, "aprovar");
    assert.equal(res.status, 422);
    assert.equal(res.body.erro.codigo, "PRAZO_APROVACAO");

    await rejeitarForaDePrazo();
    const guardada = await prisma.reserva.findUnique({ where: { id: passado.id } });
    assert.equal(guardada.estado, "REJEITADA");
    assert.equal(guardada.motivoRejeicao, "O pedido não foi decidido a tempo.");
    assert.equal(guardada.decididoPorId, null);
    assert.deepEqual(avisos.map(({ nome, dados }) => [nome, dados.id]), [["reserva.rejeitada", passado.id]]);

    // O que ainda vai a tempo fica como estava.
    const outra = await prisma.reserva.findUnique({ where: { id: futuro.id } });
    assert.equal(outra.estado, "PENDENTE");
  });

  test("T23 aprovar quando já há outra reserva no horário devolve 409", async () => {
    // Pela API isto não acontece, porque uma pendente já ocupa o horário.
    // Por isso a segunda é escrita diretamente na base de dados.
    const { id } = await criarReserva();
    await criarReserva("APROVADA");
    const res = await agir(admin, id, "aprovar");
    assert.equal(res.status, 409);
    assert.equal(res.body.erro.codigo, "CONFLITO_HORARIO");
  });

  test("aprovar e rejeitar ao mesmo tempo: só uma decisão fica", async () => {
    const { id } = await criarReserva();
    const respostas = await Promise.all([
      agir(admin, id, "aprovar"),
      agir(admin, id, "rejeitar", { motivo: "Sala em manutenção" }),
    ]);
    assert.deepEqual(respostas.map((res) => res.status).sort(), [200, 422]);
    assert.equal(avisos.length, 1);
  });

  test("uma reserva que não existe devolve 404", async () => {
    assert.equal((await agir(admin, 999999, "aprovar")).status, 404);
  });
});

describe("Eventos internos", () => {
  test("aprovar e cancelar avisam, só com o id da pessoa", async () => {
    const { id } = await criarReserva();
    await agir(admin, id, "aprovar");
    await agir(ana, id, "cancelar");
    assert.deepEqual(
      avisos.map(({ nome }) => nome),
      ["reserva.aprovada", "reserva.cancelada"]
    );
    assert.equal(avisos[0].dados.utilizadorId, ana.utilizador.id);
    assert.ok(!JSON.stringify(avisos).includes("Ana"));
  });

  test("uma decisão recusada não avisa ninguém", async () => {
    const { id } = await criarReserva("CANCELADA");
    await agir(admin, id, "aprovar");
    assert.deepEqual(avisos, []);
  });

  test("um erro em quem escuta não estraga o pedido", async () => {
    escutar("teste.erro", () => {
      throw new Error("avaria a fingir");
    });
    escutar("teste.erro.async", async () => {
      throw new Error("avaria a fingir");
    });
    assert.doesNotThrow(() => emitir("teste.erro", {}));
    assert.doesNotThrow(() => emitir("teste.erro.async", {}));
  });
});
