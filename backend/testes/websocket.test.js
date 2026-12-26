// Testa o servidor WebSocket com ligações verdadeiras (T24 do PLANO.md).
require("./ambiente");
const { test, before, beforeEach, afterEach, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { setTimeout: esperar } = require("node:timers/promises");
const { WebSocket } = require("ws");
const { prisma, prepararTestes, terminarTestes, criarSessao, enderecoWs } = require("./base");

let api;
let ana, bruno, admin; // sessões: { utilizador, token }
let sala, laboratorio;
let abertas = []; // ligações a fechar no fim de cada teste

// Abre uma ligação e guarda tudo o que ela recebe.
async function ligar() {
  const ligacao = new WebSocket(enderecoWs());
  const recebidas = [];
  ligacao.on("message", (texto) => recebidas.push(JSON.parse(texto)));
  await once(ligacao, "open");
  abertas.push(ligacao);

  return {
    ligacao,
    recebidas,
    enviar: (mensagem) => ligacao.send(JSON.stringify(mensagem)),
    // Espera até 2 segundos por uma mensagem deste tipo.
    async receber(tipo) {
      for (let tentativa = 0; tentativa < 200; tentativa++) {
        const mensagem = recebidas.find((recebida) => recebida.tipo === tipo);
        if (mensagem) return mensagem;
        await esperar(10);
      }
      assert.fail(`Não chegou nenhuma mensagem "${tipo}".`);
    },
  };
}

// Abre uma ligação já a acompanhar um recurso e, se houver sessão, autenticada.
async function acompanhar(recursoId, sessao) {
  const cliente = await ligar();
  if (sessao) cliente.enviar({ tipo: "autenticar", token: sessao.token });
  cliente.enviar({ tipo: "subscrever", recursoId });
  // As mensagens são tratadas por ordem. Quando esta chega, a autenticação já foi feita.
  await cliente.receber("subscrito");
  return cliente;
}

const comToken = (pedido, sessao) => pedido.set("Authorization", `Bearer ${sessao.token}`);
const agir = (sessao, id, acao, corpo) =>
  comToken(api.post(`/api/v1/reservas/${id}/${acao}`), sessao).send(corpo);

// Reserva pela API para depois de amanhã, das 10:00 às 12:00.
async function reservar(sessao, recursoId) {
  const inicio = new Date();
  inicio.setDate(inicio.getDate() + 2);
  inicio.setHours(10, 0, 0, 0);
  const fim = new Date(inicio);
  fim.setHours(12);
  const res = await comToken(api.post("/api/v1/reservas"), sessao).send({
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
  ana = await criarSessao("Ana", "ESTUDANTE");
  bruno = await criarSessao("Bruno", "ESTUDANTE");
  admin = await criarSessao("Admin", "ADMIN");
  sala = await prisma.recurso.create({ data: { nome: "Sala 2.14", tipo: "SALA", capacidade: 8 } });
  laboratorio = await prisma.recurso.create({
    data: { nome: "Laboratório 3.02", tipo: "SALA", capacidade: 24, requerAprovacao: true },
  });
});

beforeEach(() => prisma.reserva.deleteMany());

afterEach(() => {
  abertas.forEach((ligacao) => ligacao.terminate());
  abertas = [];
});

after(terminarTestes);

describe("T24 ocupação ao vivo", () => {
  test("quem acompanha o recurso sabe que ficou ocupado e que ficou livre, sem nomes", async () => {
    const visitante = await acompanhar(sala.id); // sem sessão
    const reserva = await reservar(ana, sala.id);
    assert.deepEqual(await visitante.receber("ocupacao.atualizada"), {
      tipo: "ocupacao.atualizada",
      recursoId: sala.id,
      inicio: reserva.inicio,
      fim: reserva.fim,
      ocupado: true,
    });

    visitante.recebidas.length = 0; // esquece as anteriores
    await agir(ana, reserva.id, "cancelar");
    assert.equal((await visitante.receber("ocupacao.atualizada")).ocupado, false);
  });

  test("quem acompanha outro recurso, ou deixou de acompanhar este, não recebe nada", async () => {
    const outro = await acompanhar(laboratorio.id);
    const saiu = await acompanhar(sala.id);
    saiu.enviar({ tipo: "anular_subscricao", recursoId: sala.id });
    saiu.enviar({ tipo: "subscrever", recursoId: laboratorio.id });
    while (saiu.recebidas.length < 2) await esperar(10);

    await reservar(ana, sala.id);
    await esperar(100);
    assert.ok(!outro.recebidas.some(({ tipo }) => tipo === "ocupacao.atualizada"));
    assert.ok(!saiu.recebidas.some(({ tipo }) => tipo === "ocupacao.atualizada"));
  });
});

describe("T24 decisão da reserva", () => {
  test("só o dono recebe a decisão, com o motivo", async () => {
    const dona = await acompanhar(laboratorio.id, ana);
    const colega = await acompanhar(laboratorio.id, bruno);
    const visitante = await acompanhar(laboratorio.id);
    const { id } = await reservar(ana, laboratorio.id);
    await agir(admin, id, "rejeitar", { motivo: "Sala em manutenção" });

    assert.deepEqual(await dona.receber("reserva.decidida"), {
      tipo: "reserva.decidida",
      reservaId: id,
      estado: "REJEITADA",
      motivoRejeicao: "Sala em manutenção",
    });
    await esperar(100);
    for (const outro of [colega, visitante]) {
      // Os outros só ficam a saber que o horário ficou ocupado e depois livre.
      const tipos = outro.recebidas.map(({ tipo }) => tipo);
      assert.deepEqual(tipos, ["subscrito", "ocupacao.atualizada", "ocupacao.atualizada"]);
    }
  });

  test("ao aprovar, o dono é avisado e a ocupação não muda", async () => {
    const { id } = await reservar(ana, laboratorio.id);
    const dona = await acompanhar(laboratorio.id, ana);
    await agir(admin, id, "aprovar");
    assert.equal((await dona.receber("reserva.decidida")).estado, "APROVADA");
    assert.ok(!dona.recebidas.some(({ tipo }) => tipo === "ocupacao.atualizada"));
  });
});

describe("T24 mensagens com problemas", () => {
  test("recebem um erro e a ligação continua a funcionar", async () => {
    const cliente = await ligar();
    cliente.ligacao.send("isto não é JSON");
    cliente.enviar({ tipo: "apagar_tudo" });
    cliente.enviar({ tipo: "subscrever", recursoId: "1" });
    cliente.enviar({ tipo: "subscrever", recursoId: 999999 });
    cliente.enviar({ tipo: "autenticar", token: "inventado" });
    cliente.enviar({ tipo: "subscrever", recursoId: sala.id });
    await cliente.receber("subscrito");
    assert.deepEqual(
      cliente.recebidas.map(({ codigo }) => codigo),
      ["VALIDACAO", "VALIDACAO", "VALIDACAO", "NAO_ENCONTRADO", "NAO_AUTENTICADO", undefined]
    );
  });

  test("não deixa acompanhar mais de 10 recursos", async () => {
    await prisma.recurso.createMany({
      data: Array.from({ length: 11 }, (_, n) => ({ nome: `Portátil ${n}`, tipo: "EQUIPAMENTO" })),
    });
    const portateis = await prisma.recurso.findMany({ where: { tipo: "EQUIPAMENTO" } });
    const cliente = await ligar();
    portateis.forEach(({ id }) => cliente.enviar({ tipo: "subscrever", recursoId: id }));
    assert.equal((await cliente.receber("erro")).codigo, "LIMITE_SUBSCRICOES");
    assert.equal(cliente.recebidas.filter(({ tipo }) => tipo === "subscrito").length, 10);
  });

  test("uma mensagem enorme fecha só essa ligação, e a API continua de pé", async () => {
    const outro = await acompanhar(sala.id);
    const abusador = await ligar();
    abusador.ligacao.send("x".repeat(2000));
    const [codigo] = await once(abusador.ligacao, "close");
    assert.equal(codigo, 1009); // 1009: mensagem grande demais

    await reservar(ana, sala.id);
    await outro.receber("ocupacao.atualizada");
  });

  test("mensagens a mais fecham a ligação", async () => {
    const abusador = await ligar();
    for (let n = 0; n < 61; n++) abusador.ligacao.send("{}");
    const [codigo] = await once(abusador.ligacao, "close");
    assert.equal(codigo, 1008);
  });
});
