// Funções partilhadas pelos testes que usam a base de dados.
const prisma = require("../src/db/prisma");

// A ordem é a do seed: primeiro o que aponta para outros, por causa do Restrict.
async function limparBase() {
  await prisma.webhookEntrega.deleteMany();
  await prisma.webhookSubscricao.deleteMany();
  await prisma.reserva.deleteMany();
  await prisma.recurso.deleteMany();
  await prisma.utilizador.deleteMany();
}

module.exports = { prisma, limparBase };
