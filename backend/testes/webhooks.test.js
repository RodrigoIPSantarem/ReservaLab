// Testa os webhooks (T25 do PLANO.md) com um servidor HTTP a sério a fazer de sistema externo.
// Demora uns segundos, porque espera mesmo entre as tentativas.
require("./ambiente");
const { test, before, beforeEach, afterEach, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const { createHmac } = require("node:crypto");
const { setTimeout: esperar } = require("node:timers/promises");
const { prisma, prepararTestes, terminarTestes, criarSessao } = require("./base");
const { ligarWebhooks } = require("../src/webhooks/envio");

let api;
let ana, admin; // sessões: { utilizador, token }
let sala, laboratorio;
let recetores = []; // servidores a fechar no fim de cada teste

const comToken = (pedido, sessao) => pedido.set("Authorization", `Bearer ${sessao.token}`);

// Abre um sistema externo que guarda o que recebe.
// respostas: o código a devolver em cada pedido. O último repete-se.
async function abrirRecetor(respostas = [200], cabecalhos = {}) {
  const pedidos = [];
  const servidor = http.createServer(async (req, res) => {
    let corpo = "";
    for await (const bocado of req) corpo += bocado;
    pedidos.push({ cabecalhos: req.headers, corpo });
    const codigo = respostas[Math.min(pedidos.length, respostas.length) - 1];
    res.writeHead(codigo, cabecalhos).end();
  });
  servidor.listen(0, "127.0.0.1");
  await once(servidor, "listening");
  recetores.push(servidor);
  return { url: `http://127.0.0.1:${servidor.address().port}/webhook`, pedidos };
}

async function subscrever(url, eventos = ["reserva.criada"]) {
  const res = await comToken(api.post("/api/v1/webhooks"), admin).send({ url, eventos });
  assert.equal(res.status, 201);
  return res.body;
}

async function verEntregas(id) {
  const res = await comToken(api.get(`/api/v1/webhooks/${id}/entregas`), admin);
  assert.equal(res.status, 200);
  return res.body.dados;
}

// Conta diretamente na base, para não gastar o limite de pedidos por minuto da API.
const contarEntregas = (id) => prisma.webhookEntrega.count({ where: { subscricaoId: id } });

// Espera até haver este número de entregas registadas, no máximo 10 segundos.
async function esperarEntregas(id, quantas) {
  for (let tentativa = 0; tentativa < 200; tentativa++) {
    if ((await contarEntregas(id)) >= quantas) return verEntregas(id);
    await esperar(50);
  }
  assert.fail(`Não chegaram a ser registadas ${quantas} entregas.`);
}

// Reserva pela API para depois de amanhã, das 10:00 às 12:00.
async function reservar(recursoId) {
  const inicio = new Date();
  inicio.setDate(inicio.getDate() + 2);
  inicio.setHours(10, 0, 0, 0);
  const fim = new Date(inicio);
  fim.setHours(12);
  const res = await comToken(api.post("/api/v1/reservas"), ana).send({
    recursoId,
    inicio,
    fim,
    numPessoas: 4,
    finalidade: "Estudo de grupo",
  });
  assert.equal(res.status, 201);
  return res.body;
}

before(async () => {
  api = await prepararTestes();
  ligarWebhooks();
  ana = await criarSessao("Ana", "ESTUDANTE");
  admin = await criarSessao("Admin", "ADMIN");
  sala = await prisma.recurso.create({ data: { nome: "Sala 2.14", tipo: "SALA", capacidade: 8 } });
  laboratorio = await prisma.recurso.create({
    data: { nome: "Laboratório 3.02", tipo: "SALA", capacidade: 24, requerAprovacao: true },
  });
});

beforeEach(async () => {
  await prisma.webhookSubscricao.deleteMany();
  await prisma.reserva.deleteMany();
});

afterEach(() => {
  recetores.forEach((servidor) => servidor.close());
  recetores = [];
});

after(terminarTestes);

describe("T25 subscrições", () => {
  test("o segredo só aparece ao criar", async () => {
    const criado = await subscrever("http://localhost:4000/webhook");
    assert.match(criado.segredo, /^[0-9a-f]{64}$/);

    const lista = await comToken(api.get("/api/v1/webhooks"), admin);
    assert.equal(lista.body.total, 1);
    assert.equal(lista.body.dados[0].id, criado.id);
    assert.ok(!JSON.stringify(lista.body).includes(criado.segredo));
  });

  test("só o ADMIN tem acesso", async () => {
    assert.equal((await api.get("/api/v1/webhooks")).status, 401);
    assert.equal((await comToken(api.get("/api/v1/webhooks"), ana)).status, 403);
    const criar = await comToken(api.post("/api/v1/webhooks"), ana).send({});
    assert.equal(criar.status, 403);
  });

  test("um endereço fora da lista permitida devolve 400", async () => {
    const proibidos = [
      "http://exemplo.pt/webhook",
      "http://169.254.169.254/", // dados internos de servidores na nuvem
      "http://localhost.exemplo.pt/",
      "http://localhost@exemplo.pt/", // o anfitrião é o exemplo.pt, não o localhost
      "ftp://localhost/",
      "isto não é um endereço",
    ];
    for (const url of proibidos) {
      const res = await comToken(api.post("/api/v1/webhooks"), admin).send({
        url,
        eventos: ["reserva.criada"],
      });
      assert.equal(res.status, 400, url);
      assert.equal(res.body.erro.detalhes[0].campo, "url");
    }
    assert.equal(await prisma.webhookSubscricao.count(), 0);
  });

  test("sem eventos, ou com um que não existe, devolve 400", async () => {
    for (const eventos of [undefined, [], ["reserva.inventada"]]) {
      const res = await comToken(api.post("/api/v1/webhooks"), admin).send({
        url: "http://localhost:4000/webhook",
        eventos,
      });
      assert.equal(res.status, 400);
    }
  });

  test("apagar a subscrição apaga as entregas, e depois devolve 404", async () => {
    const recetor = await abrirRecetor();
    const { id } = await subscrever(recetor.url);
    await comToken(api.post(`/api/v1/webhooks/${id}/teste`), admin);
    await esperarEntregas(id, 1);

    assert.equal((await comToken(api.delete(`/api/v1/webhooks/${id}`), admin)).status, 204);
    assert.equal(await contarEntregas(id), 0);
    assert.equal((await comToken(api.delete(`/api/v1/webhooks/${id}`), admin)).status, 404);
    assert.equal((await comToken(api.post(`/api/v1/webhooks/${id}/teste`), admin)).status, 404);
  });
});

describe("T25 entregas", () => {
  test("a reserva chega ao outro sistema, com a assinatura certa e sem dados pessoais", async () => {
    const recetor = await abrirRecetor();
    const { id, segredo } = await subscrever(recetor.url);
    const reserva = await reservar(sala.id);
    const [registo] = await esperarEntregas(id, 1);

    const [{ corpo, cabecalhos }] = recetor.pedidos;
    const esperada = createHmac("sha256", segredo).update(corpo).digest("hex");
    assert.equal(cabecalhos["x-reservalab-assinatura"], esperada);
    assert.equal(cabecalhos["x-reservalab-evento"], "reserva.criada");

    const entrega = JSON.parse(corpo);
    assert.equal(cabecalhos["x-reservalab-entrega"], entrega.id);
    assert.deepEqual(entrega.dados, {
      id: reserva.id,
      recursoId: sala.id,
      utilizadorId: ana.utilizador.id,
      inicio: reserva.inicio,
      fim: reserva.fim,
      estado: "APROVADA",
      motivoRejeicao: null,
    });
    assert.equal(registo.sucesso, true);
    assert.equal(registo.codigoHttp, 200);
    assert.deepEqual(registo.payload, entrega);
  });

  test("cada sistema só recebe os eventos que subscreveu", async () => {
    const recetor = await abrirRecetor();
    const { id } = await subscrever(recetor.url, ["reserva.aprovada", "recurso.desativado"]);
    const reserva = await reservar(laboratorio.id); // reserva.criada, que não foi subscrita
    await comToken(api.post(`/api/v1/reservas/${reserva.id}/aprovar`), admin);
    await esperarEntregas(id, 1);

    // Mudar a descrição não é desativar, por isso não avisa.
    const caminho = `/api/v1/recursos/${laboratorio.id}`;
    await comToken(api.patch(caminho), admin).send({ descricao: "Aulas práticas" });
    await comToken(api.patch(caminho), admin).send({ ativo: false });
    await esperarEntregas(id, 2);

    const recebidos = recetor.pedidos.map(({ corpo }) => JSON.parse(corpo));
    assert.deepEqual(
      recebidos.map(({ evento }) => evento),
      ["reserva.aprovada", "recurso.desativado"]
    );
    assert.deepEqual(recebidos[1].dados, { id: laboratorio.id, nome: "Laboratório 3.02" });
  });

  test("o teste envia um ping, mesmo sem reservas", async () => {
    const recetor = await abrirRecetor();
    const { id } = await subscrever(recetor.url);
    const res = await comToken(api.post(`/api/v1/webhooks/${id}/teste`), admin);
    assert.equal(res.status, 202);
    await esperarEntregas(id, 1);
    const entrega = JSON.parse(recetor.pedidos[0].corpo);
    assert.equal(entrega.evento, "ping");
    assert.equal(entrega.id, res.body.entregaId);
  });

  test("não segue redirecionamentos, que podiam levar a um endereço proibido", async () => {
    const proibido = await abrirRecetor();
    const recetor = await abrirRecetor([302], { Location: proibido.url });
    const { id } = await subscrever(recetor.url);
    await comToken(api.post(`/api/v1/webhooks/${id}/teste`), admin);
    const [registo] = await esperarEntregas(id, 1);
    assert.equal(registo.sucesso, false);
    assert.equal(registo.codigoHttp, 302);
    assert.equal(proibido.pedidos.length, 0);
  });
});

describe("T25 novas tentativas", () => {
  test("tenta até 3 vezes, com o mesmo id, e não atrasa a reserva", async () => {
    const recupera = await abrirRecetor([500, 500, 200]); // em baixo, mas volta a tempo
    const avariado = await abrirRecetor([500]);
    const primeira = await subscrever(recupera.url);
    const segunda = await subscrever(avariado.url);

    const inicio = Date.now();
    await reservar(sala.id);
    assert.ok(Date.now() - inicio < 1000, "a reserva não pode esperar pelos webhooks");

    const entregas = await esperarEntregas(primeira.id, 3);
    assert.deepEqual(
      entregas.map(({ tentativa, sucesso, codigoHttp }) => [tentativa, sucesso, codigoHttp]),
      [
        [3, true, 200],
        [2, false, 500],
        [1, false, 500],
      ]
    );
    const ids = recupera.pedidos.map(({ corpo }) => JSON.parse(corpo).id);
    assert.equal(new Set(ids).size, 1); // o mesmo id nas três

    // O que nunca respondeu bem fica pelas 3 tentativas.
    await esperarEntregas(segunda.id, 3);
    await esperar(500);
    assert.equal(avariado.pedidos.length, 3);
  });

  test("um sistema desligado fica registado, e apagar a subscrição para as tentativas", async () => {
    const recetor = await abrirRecetor();
    recetores[0].close(); // a partir daqui ninguém está à escuta nesta porta
    const { id } = await subscrever(recetor.url);
    await comToken(api.post(`/api/v1/webhooks/${id}/teste`), admin);
    const [registo] = await esperarEntregas(id, 1);
    assert.equal(registo.codigoHttp, null);
    assert.equal(registo.erro, "Não foi possível ligar.");

    await comToken(api.delete(`/api/v1/webhooks/${id}`), admin);
    await esperar(1500); // passa a hora da 2.ª tentativa
    assert.equal(await contarEntregas(id), 0);
  });
});
