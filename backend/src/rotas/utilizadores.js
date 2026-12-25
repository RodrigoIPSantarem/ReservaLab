// Endereços de gestão de utilizadores, debaixo de /api/v1/utilizadores. Só para o ADMIN.
const express = require("express");
const { listarUtilizadoresSchema, mudarPapelSchema } = require("../validacao/utilizadores");
const { validar, validarId } = require("../middlewares/validacao");
const { exigirAutenticacao, exigirPapel } = require("../middlewares/autenticacao");
const { listarUtilizadores, mudarPapel } = require("../servicos/utilizadores");

const router = express.Router();

router.get(
  "/",
  exigirAutenticacao,
  exigirPapel("ADMIN"),
  validar(listarUtilizadoresSchema, "query"),
  async (req, res) => {
    res.json(await listarUtilizadores(req.dadosValidados));
  }
);

// É a única forma de alguém passar a DOCENTE ou ADMIN: o registo cria sempre ESTUDANTE.
router.patch(
  "/:id/papel",
  exigirAutenticacao,
  exigirPapel("ADMIN"),
  validarId,
  validar(mudarPapelSchema),
  async (req, res) => {
    res.json(await mudarPapel(req.utilizador, req.idValidado, req.dadosValidados.papel));
  }
);

module.exports = router;
