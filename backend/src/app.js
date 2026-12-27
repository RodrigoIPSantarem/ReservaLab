// Configura o Express: proteções HTTP, leitura do pedido, rotas e erros.
// Recebe a origem CORS da configuração e encaminha pedidos para os middlewares.
const swaggerUi = require("swagger-ui-express");
const yaml = require("yaml");
const fs = require("node:fs");
const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const { corsOrigem } = require("./config/ambiente");
const { limiteGlobal } = require("./middlewares/limites");
const { naoEncontrado, tratarErros } = require("./middlewares/erros");
const rotasAuth = require("./rotas/auth");
const rotasRecursos = require("./rotas/recursos");
const rotasOcupacao = require("./rotas/ocupacao");
const rotasReservas = require("./rotas/reservas");
const rotasSaude = require("./rotas/saude");
const rotasUtilizadores = require("./rotas/utilizadores");
const rotasWebhooks = require("./rotas/webhooks");
//documento
const caminho = path.join(__dirname, "..", "..", "docs", "openapi.yaml");
const doc = fs.readFileSync(caminho, "utf8");
const documento = yaml.parse(doc);

const app = express();

// Acrescenta cabeçalhos HTTP de segurança às respostas.
app.use(helmet());

// Permite pedidos do frontend configurado e bloqueia outras origens no browser.
app.use(cors({ origin: corsOrigem }));

// Trava quem fizer demasiados pedidos, antes de gastar tempo a ler o corpo.
app.use(limiteGlobal);

// Lê corpos JSON e rejeita pedidos com mais de 10 kB.
app.use(express.json({ limit: "10kb" }));

// Regista aqui as rotas da API, todas debaixo de /api/v1.
const rotasApi = express.Router();
rotasApi.use("/auth", rotasAuth);
rotasApi.use("/recursos", rotasRecursos);
rotasApi.use("/recursos", rotasOcupacao);
rotasApi.use("/reservas", rotasReservas);
rotasApi.use("/saude", rotasSaude);
rotasApi.use("/utilizadores", rotasUtilizadores);
rotasApi.use("/webhooks", rotasWebhooks);
app.use("/api/v1", rotasApi);
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(documento));

// Tem de vir depois das rotas para apanhar caminhos que nenhuma delas tratou.
app.use(naoEncontrado);

// O middleware de erros tem de ser o último para receber erros anteriores.
app.use(tratarErros);

module.exports = app;
