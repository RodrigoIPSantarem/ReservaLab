//Rotas dos recursos
const express = require("express");
const { validar } = require("../middlewares/validacao");
const { exigirAutenticacao, exigirPapel } = require("../middlewares/autenticacao");
const { listarSchema, criarSchema, alterarSchema } = require("../validacao/recursos");
const { listar, encontrar, criar, atualizar, remover } = require("../servicos/recursos");

const router = express.Router();

router.get("/", async (req, res) => {
  const resultado = listarSchema.safeParse(req.query)
  const lista = await listar(resultado.data);
  res.json(lista);
});

router.get("/:id", async (req, res) => {
  const recurso = await encontrar(req.params.id);
  res.json(recurso);
});

router.post("/", exigirAutenticacao, exigirPapel("ADMIN"), validar(criarSchema), async (req, res) => {
  const recurso = await criar(req.dadosValidados);
  res.status(201).json(recurso);
});

router.patch("/:id", exigirAutenticacao, exigirPapel("ADMIN"), validar(alterarSchema), async (req, res) => {
  const recurso = await atualizar(req.params.id, req.dadosValidados);
  res.json(recurso);
});

router.delete("/:id", exigirAutenticacao, exigirPapel("ADMIN"), async (req, res) => {
  await remover(req.params.id);
  res.status(204).send();
});

module.exports = router;
