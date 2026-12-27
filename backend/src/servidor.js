// Arranca o servidor HTTP da API na porta definida pela configuração.
// O servidor HTTP explícito também é partilhado com os WebSockets.
const http = require("node:http");
const app = require("./app");
const { ligarWebSocket } = require("./ws/servidor");
const { ligarWebhooks } = require("./webhooks/envio");
const { rejeitarForaDePrazo } = require("./servicos/reservas");
const { porta } = require("./config/ambiente");

const UM_MINUTO = 60 * 1000; // em milissegundos

// O mesmo servidor responde à API REST e aos WebSockets, na mesma porta.
const servidor = http.createServer(app);
ligarWebSocket(servidor);

// A partir daqui, os eventos das reservas também saem para os sistemas subscritos.
ligarWebhooks();

// R12: rejeita os pedidos que passaram da hora, ao arrancar e depois de minuto a minuto.
function verificarPedidos() {
  // Se a base de dados falhar, regista e tenta no minuto seguinte. Sem o catch, a API desligava-se.
  rejeitarForaDePrazo().catch((erro) => console.error("Erro a rejeitar pedidos:", erro.message));
}
verificarPedidos();
setInterval(verificarPedidos, UM_MINUTO);

// Escuta em todas as interfaces de rede, como pede o README.
servidor.listen(porta, "0.0.0.0", () => {
  console.log(`API ReservaLab disponível na porta ${porta}.`);
});
