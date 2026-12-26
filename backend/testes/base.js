// Funções partilhadas por todos os ficheiros de teste.
const { once } = require("node:events");
const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../src/app");
const prisma = require("../src/db/prisma");
const { ligarWebSocket } = require("../src/ws/servidor");

let servidor;

// Apaga tudo, pela mesma ordem do seed: primeiro o que aponta para outros, por causa do Restrict.
async function limparBase() {
  await prisma.webhookEntrega.deleteMany();
  await prisma.webhookSubscricao.deleteMany();
  await prisma.reserva.deleteMany();
  await prisma.recurso.deleteMany();
  await prisma.utilizador.deleteMany();
}

// Corre antes dos testes: limpa a base, liga a API e devolve o que serve para lhe fazer pedidos.
async function prepararTestes() {
  await limparBase();

  // Um só servidor para todos os testes do ficheiro: é assim que a API corre a sério.
  // Se dermos a app ao supertest, ele abre e fecha um servidor em cada pedido.
  // A porta 0 pede ao sistema uma que esteja livre, para não chocar com o npm run dev.
  servidor = app.listen(0, "127.0.0.1");
  ligarWebSocket(servidor);
  await once(servidor, "listening");

  return request(servidor);
}

// O endereço dos WebSockets, com a porta que o sistema escolheu.
function enderecoWs() {
  return `ws://127.0.0.1:${servidor.address().port}/ws`;
}

// Corre depois dos testes. Sem isto as ligações ficavam abertas e o npm test não terminava.
async function terminarTestes() {
  servidor.close();
  await prisma.$disconnect();
}

// Cria um utilizador diretamente na base e devolve o token dele.
// Não passa pelo login, que é lento por causa do bcrypt e já está testado à parte.
async function criarSessao(nome, papel) {
  const email = `${nome.toLowerCase()}@exemplo.pt`;
  const utilizador = await prisma.utilizador.create({
    data: { nome, email, papel, passwordHash: "nao-usado-nestes-testes" },
  });
  const token = jwt.sign({ sub: String(utilizador.id) }, process.env.JWT_SEGREDO);
  return { utilizador, token };
}

module.exports = { prisma, prepararTestes, terminarTestes, criarSessao, enderecoWs };
