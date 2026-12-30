// Testa o cliente como uma pessoa o usa: corre o programa e lê o que ele escreve (T26 do PLANO.md).
// Em vez da API verdadeira usa uma pequena API a fingir, para testar só o cliente.
const { test, before, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { once } = require("node:events");
const { spawn } = require("node:child_process");

const PROGRAMA = path.join(__dirname, "../src/reservalab.js");

let servidor, urlApi, pastaPessoal;
let responder; // o que a API a fingir responde. Cada teste define a sua.
let pedidos; // os pedidos que ela recebeu

before(async () => {
  servidor = http.createServer(async (req, res) => {
    let corpo = "";
    for await (const parte of req) corpo += parte;
    pedidos.push({
      rota: `${req.method} ${req.url}`,
      token: req.headers.authorization,
      corpo: corpo && JSON.parse(corpo),
    });
    const [estado, dados] = responder(req);
    res.writeHead(estado, { "Content-Type": "application/json" }).end(JSON.stringify(dados));
  });
  servidor.listen(0, "127.0.0.1");
  await once(servidor, "listening");
  urlApi = `http://127.0.0.1:${servidor.address().port}`;
});

beforeEach(() => {
  pedidos = [];
  // Uma pasta pessoal nova em cada teste, para não mexer na sessão verdadeira de quem os corre.
  pastaPessoal = fs.mkdtempSync(path.join(os.tmpdir(), "reservalab-"));
});

after(() => servidor.close());

// Corre um comando e devolve o que escreveu e o código com que terminou.
async function correr(argumentos, { escrever = "", api = urlApi } = {}) {
  const processo = spawn(process.execPath, [PROGRAMA, ...argumentos], {
    // HOME é a pasta pessoal em Linux e macOS, e USERPROFILE em Windows.
    env: { ...process.env, RESERVALAB_API_URL: api, HOME: pastaPessoal, USERPROFILE: pastaPessoal },
  });
  let texto = "";
  processo.stdout.on("data", (parte) => (texto += parte));
  processo.stderr.on("data", (parte) => (texto += parte));
  processo.stdin.end(escrever);
  const [codigo] = await once(processo, "close");
  return { texto, codigo };
}

const erroDaApi = (estado, codigo, mensagem, detalhes) => [estado, { erro: { codigo, mensagem, detalhes } }];

const reserva = {
  id: 12,
  recurso: { id: 3, nome: "Sala 2.14" },
  utilizador: { id: 1, nome: "Ana" },
  inicio: "2027-01-15T14:00:00.000Z",
  fim: "2027-01-15T16:00:00.000Z",
  estado: "APROVADA",
};

async function entrar() {
  responder = () => [200, { token: "token-de-teste", utilizador: { nome: "Ana", papel: "ESTUDANTE" } }];
  return correr(["login", "--email", "ana@exemplo.pt"], { escrever: "segredo-da-ana\n" });
}

test("login guarda a sessão, e nem o token nem a palavra-passe aparecem no ecrã", async () => {
  const { texto, codigo } = await entrar();
  assert.equal(codigo, 0);
  assert.match(texto, /Olá, Ana/);
  assert.doesNotMatch(texto, /segredo-da-ana|token-de-teste/);
  assert.deepEqual(pedidos[0].corpo, { email: "ana@exemplo.pt", password: "segredo-da-ana" });

  // O comando seguinte já leva o token guardado.
  responder = () => [200, { dados: [reserva] }];
  const minhas = await correr(["minhas"]);
  assert.equal(pedidos[1].token, "Bearer token-de-teste");
  assert.match(minhas.texto, /12\s+Sala 2\.14\s+Ana\s+2027-01-15\s+14:00-16:00\s+APROVADA/);
});

test("sair apaga a sessão", async () => {
  await entrar();
  await correr(["sair"]);
  responder = () => [200, { dados: [] }];
  await correr(["minhas"]);
  assert.equal(pedidos.at(-1).token, undefined);
});

test("reservar envia as horas em UTC: no verão, 14:00 de Lisboa são 13:00", async () => {
  responder = () => [201, reserva];
  await correr([
    ...["reservar", "3", "--inicio", "2027-07-15T14:00", "--fim", "2027-07-15T16:00"],
    ...["--pessoas", "4", "--finalidade", "Estudo AMI"],
  ]);
  assert.deepEqual(pedidos[0].corpo, {
    recursoId: 3,
    inicio: "2027-07-15T13:00:00.000Z",
    fim: "2027-07-15T15:00:00.000Z",
    finalidade: "Estudo AMI",
    numPessoas: 4,
  });
});

test("disponibilidade divide o dia em livre e ocupado", async () => {
  responder = () => [200, { dados: [{ inicio: "2027-01-15T10:00:00.000Z", fim: "2027-01-15T12:00:00.000Z" }] }];
  const { texto } = await correr(["disponibilidade", "3", "--dia", "2027-01-15"]);
  assert.match(texto, /08:00-10:00\s+livre\s+10:00-12:00\s+ocupado\s+12:00-23:00\s+livre/);
});

test("com --json escreve os dados em bruto, que outro programa consegue ler", async () => {
  responder = () => [200, { dados: [reserva] }];
  const { texto } = await correr(["minhas", "--json"]);
  assert.deepEqual(JSON.parse(texto), [reserva]);
});

test("API desligada: explica o problema e termina com o código 2", async () => {
  // Na porta 1 não há nada à escuta.
  const { texto, codigo } = await correr(["minhas"], { api: "http://127.0.0.1:1" });
  assert.match(texto, /Não foi possível contactar a API/);
  assert.equal(codigo, 2);
});

test("401 manda fazer login e 403 diz que não tem permissão, com o código 3", async () => {
  responder = () => erroDaApi(401, "NAO_AUTENTICADO", "Token inválido ou expirado.");
  const semSessao = await correr(["minhas"]);
  assert.match(semSessao.texto, /reservalab login/);
  assert.equal(semSessao.codigo, 3);

  responder = () => erroDaApi(403, "SEM_PERMISSAO", "Não tem permissão para esta operação.");
  const semPapel = await correr(["aprovar", "12"]);
  assert.match(semPapel.texto, /Não tem permissão/);
  assert.equal(semPapel.codigo, 3);
});

test("409 e 400 mostram a mensagem da API e os detalhes, com o código 1", async () => {
  responder = () => erroDaApi(409, "CONFLITO_HORARIO", "Já existe uma reserva neste horário.");
  const conflito = await correr(["cancelar", "12"]);
  assert.match(conflito.texto, /Já existe uma reserva/);
  assert.equal(conflito.codigo, 1);

  responder = () => erroDaApi(400, "VALIDACAO", "Inválido.", [{ campo: "fim", motivo: "Tem de ser depois." }]);
  assert.match((await correr(["cancelar", "12"])).texto, /- fim: Tem de ser depois\./);
});

test("comando mal escrito mostra como se usa, com o código 64, e não chama a API", async () => {
  for (const argumentos of [[], ["inventado"], ["cancelar"], ["cancelar", "abc"], ["minhas", "--xpto"], ["login"]]) {
    const { codigo } = await correr(argumentos);
    assert.equal(codigo, 64, argumentos.join(" "));
  }
  const semHoras = await correr(["reservar", "3"]);
  assert.match(semHoras.texto, /Falta: --inicio, --fim, --finalidade\s+Uso: reservalab reservar/);

  // Um dia que não existe não pode passar em silêncio para o mês seguinte.
  const diaFalso = await correr(["disponibilidade", "3", "--dia", "2027-02-30"]);
  assert.match(diaFalso.texto, /--dia tem de ser como 2026-12-28\./);
  assert.equal(diaFalso.codigo, 64);
  assert.equal(pedidos.length, 0);
});
