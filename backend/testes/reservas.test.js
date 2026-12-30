// Testa as reservas pela API (T09, T11, T12 e T14 a T18 do PLANO.md).
require("./ambiente");
const { test, before, beforeEach, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const { prisma, prepararTestes, terminarTestes, criarSessao } = require("./base");

let api;
let ana, bruno, rui, admin; // sessões: { utilizador, token }
let sala, laboratorio, portatil; // recursos

// Uma data daqui a uns dias, a uma certa hora de Lisboa.
// O ambiente.js põe os testes no fuso de Lisboa, por isso o setHours usa essa hora.
function em(dias, horas, minutos = 0) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  d.setHours(horas, minutos, 0, 0);
  return d;
}

// Um pedido de reserva válido. Cada teste muda só o que lhe interessa.
const pedido = (mudancas = {}) => ({
  recursoId: sala.id,
  inicio: em(2, 10),
  fim: em(2, 12),
  numPessoas: 4,
  finalidade: "Estudo de grupo",
  ...mudancas,
});

// Atalhos para os pedidos que se repetem.
const comToken = (pedidoHttp, sessao) => pedidoHttp.set("Authorization", `Bearer ${sessao.token}`);
const reservar = (sessao, mudancas) => comToken(api.post("/api/v1/reservas"), sessao).send(pedido(mudancas));
const cancelar = (sessao, id) => comToken(api.post(`/api/v1/reservas/${id}/cancelar`), sessao);
const ver = (sessao, caminho) => comToken(api.get(`/api/v1/reservas${caminho}`), sessao);

before(async () => {
  api = await prepararTestes();
  ana = await criarSessao("Ana", "ESTUDANTE");
  bruno = await criarSessao("Bruno", "ESTUDANTE");
  rui = await criarSessao("Rui", "DOCENTE");
  admin = await criarSessao("Admin", "ADMIN");

  sala = await prisma.recurso.create({ data: { nome: "Sala 2.14", tipo: "SALA", capacidade: 8 } });
  laboratorio = await prisma.recurso.create({
    data: { nome: "Laboratório 3.02", tipo: "SALA", capacidade: 24, requerAprovacao: true },
  });
  portatil = await prisma.recurso.create({ data: { nome: "Portátil 07", tipo: "EQUIPAMENTO" } });
});

// Cada teste começa sem reservas, para não depender dos anteriores.
beforeEach(() => prisma.reserva.deleteMany());

after(terminarTestes);

describe("Criar", () => {
  test("T12 num recurso normal fica logo APROVADA", async () => {
    const res = await reservar(ana);
    assert.equal(res.status, 201);
    assert.equal(res.body.estado, "APROVADA");
    assert.equal(res.body.recurso.nome, "Sala 2.14");
    assert.equal(res.body.utilizador.id, ana.utilizador.id);
  });

  test("T12 num recurso que exige aprovação, o estudante fica PENDENTE e o docente APROVADA", async () => {
    const estudante = await reservar(ana, { recursoId: laboratorio.id });
    const docente = await reservar(rui, { recursoId: laboratorio.id, inicio: em(3, 10), fim: em(3, 12) });
    assert.equal(estudante.body.estado, "PENDENTE");
    assert.equal(docente.body.estado, "APROVADA");
  });

  test("T13 um horário inválido devolve 400 pela API", async () => {
    const res = await reservar(ana, { fim: em(2, 9) });
    assert.equal(res.status, 400);
    assert.equal(res.body.erro.detalhes[0].campo, "fim");
  });

  test("não aceita estado nem dono enviados no pedido", async () => {
    const res = await reservar(ana, {
      recursoId: laboratorio.id,
      estado: "APROVADA",
      utilizadorId: bruno.utilizador.id,
    });
    assert.equal(res.body.estado, "PENDENTE");
    assert.equal(res.body.utilizador.id, ana.utilizador.id);
  });

  test("sem sessão devolve 401 e o ADMIN não pode reservar (403)", async () => {
    assert.equal((await api.post("/api/v1/reservas").send(pedido())).status, 401);
    assert.equal((await reservar(admin)).status, 403);
  });

  test("recurso que não existe devolve 404", async () => {
    assert.equal((await reservar(ana, { recursoId: 999999 })).status, 404);
  });

  test("T20 recurso inativo devolve 422", async () => {
    const velho = await prisma.recurso.create({
      data: { nome: "Sala fechada", tipo: "SALA", capacidade: 5, ativo: false },
    });
    const res = await reservar(ana, { recursoId: velho.id });
    assert.equal(res.status, 422);
    assert.equal(res.body.erro.codigo, "RECURSO_INATIVO");
  });

  test("T17 mais pessoas do que a capacidade devolve 422", async () => {
    const res = await reservar(ana, { numPessoas: 9 });
    assert.equal(res.status, 422);
    assert.equal(res.body.erro.codigo, "CAPACIDADE_EXCEDIDA");
  });

  test("numa sala o número de pessoas é obrigatório, num equipamento não", async () => {
    assert.equal((await reservar(ana, { numPessoas: undefined })).status, 400);
    assert.equal((await reservar(ana, { recursoId: portatil.id, numPessoas: undefined })).status, 201);
  });

  test("T16 a terceira reserva ativa de um estudante devolve 422", async () => {
    await reservar(ana, { inicio: em(2, 8), fim: em(2, 9) });
    await reservar(ana, { inicio: em(2, 9), fim: em(2, 10) });
    const terceira = await reservar(ana, { inicio: em(2, 10), fim: em(2, 11) });
    assert.equal(terceira.status, 422);
    assert.equal(terceira.body.erro.codigo, "LIMITE_RESERVAS");
  });
});

describe("Sobreposição (R2)", () => {
  test("T14 horário que toca noutro devolve 409, e outra sala à mesma hora não", async () => {
    await reservar(ana); // 10:00 às 12:00
    const conflito = await reservar(bruno, { inicio: em(2, 11), fim: em(2, 13) });
    assert.equal(conflito.status, 409);
    assert.equal(conflito.body.erro.codigo, "CONFLITO_HORARIO");
    assert.equal((await reservar(bruno, { recursoId: laboratorio.id })).status, 201);
  });

  test("T14 começar exatamente quando a outra acaba é aceite", async () => {
    await reservar(ana); // 10:00 às 12:00
    assert.equal((await reservar(bruno, { inicio: em(2, 12), fim: em(2, 13) })).status, 201);
  });

  test("T14 uma reserva cancelada liberta o horário", async () => {
    const primeira = await reservar(ana);
    await cancelar(ana, primeira.body.id);
    assert.equal((await reservar(bruno)).status, 201);
  });

  test("T15 dois pedidos ao mesmo tempo para o mesmo horário: só um fica", async () => {
    // Promise.all envia os dois sem esperar pela resposta do primeiro.
    const respostas = await Promise.all([reservar(ana), reservar(bruno)]);
    const estados = respostas.map((r) => r.status).sort();
    assert.deepEqual(estados, [201, 409]);
    assert.equal(await prisma.reserva.count(), 1);
  });

  test("dois pedidos ao mesmo tempo para salas diferentes: ficam os dois", async () => {
    const respostas = await Promise.all([reservar(ana), reservar(bruno, { recursoId: laboratorio.id })]);
    assert.deepEqual(respostas.map((r) => r.status), [201, 201]);
  });
});

describe("Ver e listar", () => {
  test("T09 a reserva de outra pessoa devolve 404 ao ver e ao cancelar", async () => {
    const { body } = await reservar(ana);
    assert.equal((await ver(bruno, `/${body.id}`)).status, 404);
    assert.equal((await cancelar(bruno, body.id)).status, 404);
    assert.equal((await ver(admin, `/${body.id}`)).status, 200);
  });

  test("cada um lista só as suas, e o ADMIN lista todas", async () => {
    await reservar(ana);
    await reservar(bruno, { inicio: em(3, 10), fim: em(3, 12) });
    assert.equal((await ver(ana, "")).body.total, 1);
    assert.equal((await ver(admin, "")).body.total, 2);
  });

  test("filtra por estado e divide em páginas", async () => {
    await reservar(rui, { inicio: em(2, 8), fim: em(2, 9) });
    await reservar(rui, { inicio: em(2, 9), fim: em(2, 10) });
    await reservar(ana, { recursoId: laboratorio.id });

    const pendentes = await ver(admin, "?estado=PENDENTE");
    assert.equal(pendentes.body.total, 1);

    const pagina = await ver(admin, "?limite=2&pagina=2");
    assert.equal(pagina.body.dados.length, 1);
    assert.equal(pagina.body.total, 3);
    assert.equal((await ver(admin, "?limite=500")).status, 400);
    const invalida = await ver(admin, "?pagina=abc");
    assert.equal(invalida.body.erro.detalhes[0].motivo, "A página não é válida.");
  });

  test("um id que não é número devolve 400", async () => {
    assert.equal((await ver(ana, "/abc")).status, 400);
    assert.equal((await ver(ana, "/%E0%A4%A")).status, 400); // endereço que não se consegue ler
  });
});

describe("Cancelar (R7)", () => {
  test("T18 cancelar duas vezes devolve 422 à segunda", async () => {
    const { body } = await reservar(ana);
    const primeira = await cancelar(ana, body.id);
    assert.equal(primeira.body.estado, "CANCELADA");
    assert.ok(primeira.body.canceladoEm);
    assert.equal((await cancelar(ana, body.id)).status, 422);
  });

  test("T18 a menos de 1 hora devolve 422 ao dono, mas o ADMIN pode", async () => {
    // Criada diretamente na base, porque pela API o horário tinha de ser à meia hora certa.
    const agora = Date.now();
    const reserva = await prisma.reserva.create({
      data: {
        recursoId: sala.id,
        utilizadorId: ana.utilizador.id,
        inicio: new Date(agora + 30 * 60 * 1000),
        fim: new Date(agora + 90 * 60 * 1000),
        finalidade: "Quase a começar",
        estado: "APROVADA",
      },
    });
    const dono = await cancelar(ana, reserva.id);
    assert.equal(dono.status, 422);
    assert.equal(dono.body.erro.codigo, "PRAZO_CANCELAMENTO");
    assert.equal((await cancelar(admin, reserva.id)).status, 200);
  });
});

describe("Ocupação pública (R10)", () => {
  const ocupacao = (id, de, ate) =>
    api.get(`/api/v1/recursos/${id}/ocupacao`).query({ de: de.toISOString(), ate: ate.toISOString() });

  test("T11 mostra só os horários, sem nomes nem emails", async () => {
    await reservar(ana);
    const res = await ocupacao(sala.id, em(1, 0), em(7, 0));
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.dados, [{ inicio: em(2, 10).toISOString(), fim: em(2, 12).toISOString() }]);
  });

  test("recusa períodos com mais de 14 dias e recursos que não existem", async () => {
    assert.equal((await ocupacao(sala.id, em(1, 0), em(16, 0))).status, 400);
    assert.equal((await ocupacao(999999, em(1, 0), em(7, 0))).status, 404);
  });
});
