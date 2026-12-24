//Rota da saúde: verifica o estado do servidor.
const express = require("express");
const router = express.Router();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
//Se a base de dados estiver ligada, devolve a resposta. Se não, devolve uma resposta de erro.
router.get("/", async(req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.json({"estado": "ok"});
  } catch(erro) {
    return res.status(503).json({"estado": "down"});
  }
});
module.exports = router;