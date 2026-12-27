// Endereços das subscrições de webhooks, debaixo de /api/v1/webhooks. Só para o ADMIN.
const express = require("express");
const { listarWebhooksSchema, criarWebhookSchema } = require("../validacao/webhooks");
const { validar, validarId } = require("../middlewares/validacao");
const { exigirAutenticacao, exigirPapel } = require("../middlewares/autenticacao");
const {
  listarWebhooks,
  criarWebhook,
  removerWebhook,
  testarWebhook,
  listarEntregas,
} = require("../servicos/webhooks");

const router = express.Router();

// Vale para todas as rotas deste ficheiro, para não haver o risco de esquecer uma.
router.use(exigirAutenticacao, exigirPapel("ADMIN"));

router.get("/", validar(listarWebhooksSchema, "query"), async (req, res) => {
  res.json(await listarWebhooks(req.dadosValidados));
});

router.post("/", validar(criarWebhookSchema), async (req, res) => {
  res.status(201).json(await criarWebhook(req.utilizador, req.dadosValidados));
});

router.delete("/:id", validarId, async (req, res) => {
  await removerWebhook(req.idValidado);
  res.status(204).send();
});

// 202: aceitámos o pedido, mas ainda não se sabe se a entrega correu bem.
router.post("/:id/teste", validarId, async (req, res) => {
  res.status(202).json(await testarWebhook(req.idValidado));
});

router.get("/:id/entregas", validarId, async (req, res) => {
  res.json(await listarEntregas(req.idValidado));
});

module.exports = router;
