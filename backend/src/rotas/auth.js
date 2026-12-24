// Endereços de autenticação, debaixo de /api/v1/auth.
// Cada rota só junta as peças: limite, validação, serviço e resposta.
const express = require("express");
const { registoSchema, loginSchema } = require("../validacao/auth");
const { validar } = require("../middlewares/validacao");
const { limiteLogin } = require("../middlewares/limites");
const { exigirAutenticacao } = require("../middlewares/autenticacao");
const { registar, iniciarSessao } = require("../servicos/autenticacao");

const router = express.Router();

// Não há try/catch nas rotas: o Express 5 apanha os erros das funções async
// e envia-os para o tratarErros.

// Criar conta. 201 significa "criado".
router.post("/registo", validar(registoSchema), async (req, res) => {
  const utilizador = await registar(req.dadosValidados);
  res.status(201).json(utilizador);
});

// Entrar. O limite vem primeiro, para contar todas as tentativas.
router.post("/login", limiteLogin, validar(loginSchema), async (req, res) => {
  const sessao = await iniciarSessao(req.dadosValidados);
  res.json(sessao);
});

// Quem sou eu? O exigirAutenticacao já pôs o utilizador em req.utilizador.
router.get("/eu", exigirAutenticacao, (req, res) => {
  res.json(req.utilizador);
});

module.exports = router;
