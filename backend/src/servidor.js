const http = require("node:http");
const app = require("./app");
const { porta } = require("./config/ambiente");

// Usa um servidor HTTP explícito para permitir ligar WebSockets mais tarde.
const servidor = http.createServer(app);

// Escuta em todas as interfaces de rede, como pede o README.
servidor.listen(porta, "0.0.0.0", () => {
  console.log(`API ReservaLab disponível na porta ${porta}.`);
});
