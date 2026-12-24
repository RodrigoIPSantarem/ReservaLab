//Rota da saúde: verifica o estado do servidor.
const express = require("express");
const router = express.Router();
//Se o servidor estiver ligado, devolve a resposta.
router.get("/", (req, res) => {res.json({"estado": "ok"});});
module.exports = router;