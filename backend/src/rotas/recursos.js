//Rotas dos recursos
const express = require("express");
const { validar, validarId } = require("../middlewares/validacao");
const { exigirAutenticacao, exigirPapel } = require("../middlewares/autenticacao");
const { listarSchema, criarSchema, alterarSchema } = require("../validacao/recursos");
const { listar, encontrar, criar, atualizar, remover } = require("../servicos/recursos");

const router = express.Router();

router.get("/", validar(listarSchema, "query"), async (req, res) => {
  const lista = await listar(req.dadosValidados);
  res.json(lista);
});

router.get("/:id", validarId, async (req, res) => {
  const recurso = await encontrar(req.idValidado);
  res.json(recurso);
});

router.post("/", exigirAutenticacao, exigirPapel("ADMIN"), validar(criarSchema), async (req, res) => {
  const recurso = await criar(req.dadosValidados);
  res.status(201).json(recurso);
});

router.patch("/:id", exigirAutenticacao, exigirPapel("ADMIN"), validarId, validar(alterarSchema), async (req, res) => {
  const recurso = await atualizar(req.idValidado, req.dadosValidados);
  res.json(recurso);
});

router.delete("/:id", exigirAutenticacao, exigirPapel("ADMIN"), validarId, async (req, res) => {
  await remover(req.idValidado);
  res.status(204).send();
});

module.exports = router;
