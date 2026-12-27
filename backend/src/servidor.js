// Arranca o servidor HTTP da API na porta definida pela configuração.
// O servidor HTTP explícito também é partilhado com os WebSockets.
const http = require("node:http");
const app = require("./app");
const { ligarWebSocket } = require("./ws/servidor");
const { ligarWebhooks } = require("./webhooks/envio");
const { porta } = require("./config/ambiente");

// O mesmo servidor responde à API REST e aos WebSockets, na mesma porta.
const servidor = http.createServer(app);
ligarWebSocket(servidor);

// A partir daqui, os eventos das reservas também saem para os sistemas subscritos.
ligarWebhooks();

// Escuta em todas as interfaces de rede, como pede o README.
servidor.listen(porta, "0.0.0.0", () => {
  console.log(`API ReservaLab disponível na porta ${porta}.`);
});
