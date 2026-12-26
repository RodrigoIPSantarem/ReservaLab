// Endereços das reservas, debaixo de /api/v1/reservas.
// Todas exigem sessão. Quem é o utilizador vem sempre de req.utilizador, nunca do pedido.
const express = require("express");
const {
  criarReservaSchema,
  listarReservasSchema,
  rejeitarReservaSchema,
} = require("../validacao/reservas");
const { validar, validarId } = require("../middlewares/validacao");
const { exigirAutenticacao, exigirPapel } = require("../middlewares/autenticacao");
const reservas = require("../servicos/reservas");

const router = express.Router();

// As minhas reservas. O ADMIN recebe as de todos.
router.get("/", exigirAutenticacao, validar(listarReservasSchema, "query"), async (req, res) => {
  res.json(await reservas.listarReservas(req.utilizador, req.dadosValidados));
});

// Detalhe de uma reserva.
router.get("/:id", exigirAutenticacao, validarId, async (req, res) => {
  res.json(await reservas.obterReserva(req.utilizador, req.idValidado));
});

// Criar. O ADMIN não reserva: só gere.
router.post(
  "/",
  exigirAutenticacao,
  exigirPapel("ESTUDANTE", "DOCENTE"),
  validar(criarReservaSchema),
  async (req, res) => {
    res.status(201).json(await reservas.criarReserva(req.utilizador, req.dadosValidados));
  }
);

// Cancelar é uma ação, e não um DELETE, porque a reserva não se apaga: muda de estado.
router.post("/:id/cancelar", exigirAutenticacao, validarId, async (req, res) => {
  res.json(await reservas.cancelarReserva(req.utilizador, req.idValidado));
});

// Aprovar e rejeitar um pedido pendente. Só o ADMIN.
router.post("/:id/aprovar", exigirAutenticacao, exigirPapel("ADMIN"), validarId, async (req, res) => {
  res.json(await reservas.aprovarReserva(req.utilizador, req.idValidado));
});

router.post(
  "/:id/rejeitar",
  exigirAutenticacao,
  exigirPapel("ADMIN"),
  validarId,
  validar(rejeitarReservaSchema),
  async (req, res) => {
    res.json(await reservas.rejeitarReserva(req.utilizador, req.idValidado, req.dadosValidados.motivo));
  }
);

module.exports = router;
