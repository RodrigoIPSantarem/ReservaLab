// Testa registo, login e sessão pela API, como um cliente a usaria (T01 a T07 e T10 do PLANO.md).
require("./ambiente");
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");
const { prisma, limparBase } = require("./base");

const PASSWORD = "palavra-passe-de-teste";

const registar = (dados) => request(app).post("/api/v1/auth/registo").send(dados);
const entrar = (email, password) => request(app).post("/api/v1/auth/login").send({ email, password });
const verSessao = (token) =>
  request(app).get("/api/v1/auth/eu").set("Authorization", `Bearer ${token}`);

before(async () => {
  await limparBase();
  // Conta usada por vários testes. Os que a alteram criam a sua própria conta.
  await registar({ nome: "Ana Teste", email: "ana@exemplo.pt", password: PASSWORD });
});

// Sem isto a ligação ficava aberta e o npm test não terminava.
after(() => prisma.$disconnect());

describe("Registo", () => {
  test("T01 registo válido devolve 201 sem o hash da palavra-passe", async () => {
    const res = await registar({ nome: "Rui Teste", email: "rui@exemplo.pt", password: PASSWORD });

    assert.equal(res.status, 201);
    // Compara a lista exata de campos: se um dia sair um a mais, o teste falha.
    assert.deepEqual(Object.keys(res.body).sort(), ["email", "id", "nome", "papel"]);
  });

  test("T02 email já usado, com maiúsculas diferentes, devolve 409", async () => {
    const res = await registar({ nome: "Outra Ana", email: "ANA@Exemplo.PT", password: PASSWORD });

    assert.equal(res.status, 409);
    assert.equal(res.body.erro.codigo, "CONFLITO");
  });

  test("T03 palavra-passe curta devolve 400 com o campo em detalhes", async () => {
    const res = await registar({ nome: "Eva Teste", email: "eva@exemplo.pt", password: "curta" });

    assert.equal(res.status, 400);
    assert.equal(res.body.erro.codigo, "VALIDACAO");
    assert.deepEqual(res.body.erro.detalhes.map((d) => d.campo), ["password"]);
  });

  test("palavra-passe com mais de 72 bytes é recusada, porque o bcrypt ignorava o resto", async () => {
    const res = await registar({ nome: "Eva Teste", email: "eva@exemplo.pt", password: "a".repeat(73) });

    assert.equal(res.status, 400);
  });

  test("T04 papel ADMIN no corpo é ignorado e cria um ESTUDANTE", async () => {
    const res = await registar({
      nome: "Mau Teste",
      email: "mau@exemplo.pt",
      password: PASSWORD,
      papel: "ADMIN",
    });

    assert.equal(res.status, 201);
    // Confirma na base de dados e não só na resposta.
    const guardado = await prisma.utilizador.findUnique({ where: { email: "mau@exemplo.pt" } });
    assert.equal(guardado.papel, "ESTUDANTE");
  });
});

describe("Login", () => {
  test("login certo devolve um token que abre a sessão", async () => {
    const login = await entrar("ana@exemplo.pt", PASSWORD);
    assert.equal(login.status, 200);

    const sessao = await verSessao(login.body.token);
    assert.equal(sessao.status, 200);
    assert.equal(sessao.body.email, "ana@exemplo.pt");
    assert.equal(sessao.body.passwordHash, undefined);
  });

  test("T05 email inexistente e palavra-passe errada dão a mesma resposta 401", async () => {
    const semConta = await entrar("ninguem@exemplo.pt", PASSWORD);
    const errada = await entrar("ana@exemplo.pt", "palavra-passe-errada");

    assert.equal(semConta.status, 401);
    assert.equal(errada.status, 401);
    assert.deepEqual(semConta.body, errada.body);
  });

  test("T06 a sexta tentativa no mesmo minuto devolve 429", async () => {
    // Email só deste teste, porque o limite conta por IP e email.
    for (let tentativa = 1; tentativa <= 5; tentativa++) {
      const res = await entrar("limite@exemplo.pt", "palavra-passe-errada");
      assert.equal(res.status, 401, `tentativa ${tentativa}`);
    }

    const sexta = await entrar("limite@exemplo.pt", "palavra-passe-errada");
    assert.equal(sexta.status, 429);
    assert.equal(sexta.body.erro.codigo, "DEMASIADOS_PEDIDOS");
  });
});

describe("Sessão", () => {
  test("T07 sem token devolve 401", async () => {
    const res = await request(app).get("/api/v1/auth/eu");
    assert.equal(res.status, 401);
  });

  test("T07 token adulterado ou expirado devolve 401", async () => {
    const ana = await prisma.utilizador.findUnique({ where: { email: "ana@exemplo.pt" } });
    const opcoes = { subject: String(ana.id) };

    // Assinado com outro segredo: é o que teria quem tentasse fabricar um token.
    const falsificado = jwt.sign({}, "outro-segredo-qualquer-com-mais-de-32-caracteres", opcoes);
    const expirado = jwt.sign({}, process.env.JWT_SEGREDO, { ...opcoes, expiresIn: -1 });

    assert.equal((await verSessao(falsificado)).status, 401);
    assert.equal((await verSessao(expirado)).status, 401);
  });

  test("T10 depois de desativar a conta, o token antigo deixa de funcionar", async () => {
    const email = "sai@exemplo.pt";
    await registar({ nome: "Sai Teste", email, password: PASSWORD });
    const { token } = (await entrar(email, PASSWORD)).body;
    assert.equal((await verSessao(token)).status, 200);

    await prisma.utilizador.update({ where: { email }, data: { ativo: false } });

    assert.equal((await verSessao(token)).status, 401);
  });
});
