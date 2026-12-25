// Testa a gestão de utilizadores pela API.
require("./ambiente");
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const { prepararTestes, terminarTestes, criarSessao } = require("./base");

let api, ana, admin;

const comToken = (pedidoHttp, sessao) => pedidoHttp.set("Authorization", `Bearer ${sessao.token}`);
const listar = (sessao, filtro = "") => comToken(api.get(`/api/v1/utilizadores${filtro}`), sessao);
const mudar = (sessao, id, papel) =>
  comToken(api.patch(`/api/v1/utilizadores/${id}/papel`), sessao).send({ papel });

before(async () => {
  api = await prepararTestes();
  ana = await criarSessao("Ana", "ESTUDANTE");
  admin = await criarSessao("Zita", "ADMIN");
});

after(terminarTestes);

describe("Utilizadores", () => {
  test("T08 um estudante recebe 403 ao listar e ao mudar papéis", async () => {
    assert.equal((await listar(ana)).status, 403);
    assert.equal((await mudar(ana, ana.utilizador.id, "ADMIN")).status, 403);
  });

  test("o ADMIN lista por páginas, e o hash nunca aparece", async () => {
    const res = await listar(admin, "?limite=1");
    assert.equal(res.body.total, 2);
    assert.equal(res.body.dados.length, 1);
    assert.deepEqual(Object.keys(res.body.dados[0]).sort(), ["email", "id", "nome", "papel"]);
  });

  test("mudar o papel tem efeito imediato, com o mesmo token", async () => {
    assert.equal((await mudar(admin, ana.utilizador.id, "ADMIN")).body.papel, "ADMIN");
    // O token da Ana é o antigo, mas o papel é lido da base de dados em cada pedido.
    assert.equal((await listar(ana)).status, 200);
    await mudar(admin, ana.utilizador.id, "ESTUDANTE");
    assert.equal((await listar(ana)).status, 403);
  });

  test("um ADMIN não pode mudar o próprio papel", async () => {
    const res = await mudar(admin, admin.utilizador.id, "ESTUDANTE");
    assert.equal(res.status, 422);
    assert.equal(res.body.erro.codigo, "PROPRIO_PAPEL");
  });

  test("papel inventado devolve 400 e utilizador inexistente devolve 404", async () => {
    assert.equal((await mudar(admin, ana.utilizador.id, "CHEFE")).status, 400);
    assert.equal((await mudar(admin, 999999, "DOCENTE")).status, 404);
  });
});
