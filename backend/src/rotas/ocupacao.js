// Horários ocupados de um recurso: GET /api/v1/recursos/:id/ocupacao?de=...&ate=...
// É pública, para qualquer pessoa ver a grelha antes de entrar.
// Está separada das outras rotas de recursos porque pertence às reservas.
const express = require("express");
const { ocupacaoSchema } = require("../validacao/reservas");
const { validar, validarId } = require("../middlewares/validacao");
const { listarOcupacao } = require("../servicos/reservas");

const router = express.Router();

router.get("/:id/ocupacao", validarId, validar(ocupacaoSchema, "query"), async (req, res) => {
  res.json(await listarOcupacao(req.idValidado, req.dadosValidados));
});

module.exports = router;
