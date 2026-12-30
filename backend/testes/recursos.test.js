require("./ambiente");
const { test, before, after, describe } = require("node:test");
const { prisma, prepararTestes, terminarTestes, criarSessao } = require("./base");
const assert = require("node:assert/strict");
let api;
let ana, admin; // sessões: { utilizador, token }
let sala, laboratorio, portatil; // recursos
before(async () => {
  api = await prepararTestes();
  ana = await criarSessao("Ana", "ESTUDANTE");
  admin = await criarSessao("Admin", "ADMIN");
  sala = await prisma.recurso.create({ data: { nome: "Sala 2.14", tipo: "SALA", capacidade: 8, ativo: false } });
  laboratorio = await prisma.recurso.create({
    data: { nome: "Laboratório 3.02", tipo: "SALA", capacidade: 24 },
  });
  portatil = await prisma.recurso.create({ data: { nome: "Portátil 07", tipo: "EQUIPAMENTO" } });
});

after(terminarTestes);

function em(dias, horas, minutos = 0) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  d.setHours(horas, minutos, 0, 0);
  return d;
}

const comToken = (pedidoHttp, sessao) => pedidoHttp.set("Authorization", `Bearer ${sessao.token}`);
const criar = (sessao, dados) => comToken(api.post("/api/v1/recursos"), sessao).send(dados);
const atualizar = (sessao, id, dados) => comToken(api.patch(`/api/v1/recursos/${id}`), sessao).send(dados);
const apagar = (sessao, id) => comToken(api.delete(`/api/v1/recursos/${id}`), sessao);
const reservar = (sessao, dados) => comToken(api.post("/api/v1/reservas"), sessao).send(dados);

describe("Recursos", () => {
  test("T08 (parte) ESTUDANTE em POST /recursos devolve 403", async () => {
    const res = await criar(ana, { nome: "Exemplo", tipo: "EQUIPAMENTO" });

    assert.equal(res.status, 403);
    assert.equal(res.body.erro.codigo, "SEM_PERMISSAO");
  });

  test("T19 (parte 1) CRUD de recursos pelo ADMIN", async () => {
    const res = await criar(admin, { nome: "Portátil 08", tipo: "EQUIPAMENTO" });
    const id = res.body.id;
    const res2 = await api.get("/api/v1/recursos").query({ pesquisa: "Portátil 08" });
    const res3 = await atualizar(admin, id, { nome: "Portátil 09" });
    const res4 = await apagar(admin, id);
    const res5 = await api.get("/api/v1/recursos").query({ pesquisa: "Portátil 09" });
    assert.equal(res.status, 201);
    assert.equal(res2.status, 200);
    assert.equal(res2.body.dados[0].nome, "Portátil 08");
    assert.equal(res3.status, 200);
    assert.equal(res3.body.nome, "Portátil 09");
    assert.equal(res4.status, 204);
    assert.equal(res5.status, 200);
    assert.equal(res5.body.total, 0);
    // O % é texto e não um curinga: nenhum nome o tem, por isso não encontra nada.
    const res6 = await api.get("/api/v1/recursos").query({ pesquisa: "%" });
    assert.equal(res6.body.total, 0);
  });

  test("T19 (parte 2) nome duplicado devolve 409", async () => {
    const res = await criar(admin, { nome: "Portátil 07", tipo: "EQUIPAMENTO" });

    assert.equal(res.status, 409);
    assert.equal(res.body.erro.codigo, "CONFLITO");
    // O _ é texto e não um curinga: este nome não é repetido.
    assert.equal((await criar(admin, { nome: "Portátil_07", tipo: "EQUIPAMENTO" })).status, 201);
  });

  test("T19 (parte 3) nome duplicado devolve 409", async () => {
    const res = await atualizar(admin, sala.id, { nome: "Portátil 07" });

    assert.equal(res.status, 409);
    assert.equal(res.body.erro.codigo, "CONFLITO");
  });

  test("T20 R5: reservar recurso inativo devolve 422", async () => {
    const res = await reservar(ana, { recursoId: sala.id, inicio: em(2, 10), fim: em(2, 12), numPessoas: 4, finalidade: "Estudo de grupo", });

    assert.equal(res.status, 422);
    assert.equal(res.body.erro.codigo, "RECURSO_INATIVO");
  });

  test("T21 R9: apagar recurso com reservas futuras devolve 409", async () => {
    await reservar(ana, { recursoId: laboratorio.id, inicio: em(2, 10), fim: em(2, 12), numPessoas: 4, finalidade: "Estudo de grupo", });
    const res = await apagar(admin, laboratorio.id );

    assert.equal(res.status, 409);
    assert.equal(res.body.erro.codigo, "RECURSO_COM_RESERVAS");
    // Uma reserva cancelada também impede: o histórico não se perde.
    await prisma.reserva.updateMany({ data: { estado: "CANCELADA" } });
    assert.equal((await apagar(admin, laboratorio.id)).status, 409);
  });
});
