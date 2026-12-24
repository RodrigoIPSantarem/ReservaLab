// Partilha uma única ligação ao PostgreSQL por processo da API.
// Os serviços importam este cliente em vez de criarem um por pedido.
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

module.exports = prisma;
