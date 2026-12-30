// Limita os pedidos por minuto, para travar abusos
// e quem tenta adivinhar palavras-passe.
const { rateLimit, ipKeyGenerator } = require("express-rate-limit");
const ErroApp = require("../utils/ErroApp");

const UM_MINUTO = 60 * 1000; // em milissegundos

// Chamada quando alguém passa o limite. Usa o ErroApp para a resposta
// sair no mesmo formato dos outros erros.
function limiteUltrapassado(req, res, next) {
  next(new ErroApp(429, "DEMASIADOS_PEDIDOS", "Demasiados pedidos. Tente de novo dentro de um minuto."));
}

// Para toda a API: 100 pedidos por minuto por endereço IP.
const limiteGlobal = rateLimit({
  windowMs: UM_MINUTO,
  limit: 100,
  handler: limiteUltrapassado,
});

// Para o login: 5 tentativas por minuto por IP e email.
// Só por IP, uma turma na mesma rede bloqueava-se toda.
// Só por email, qualquer pessoa podia bloquear a conta de outra.
const limiteLogin = rateLimit({
  windowMs: UM_MINUTO,
  limit: 5,
  handler: limiteUltrapassado,
  keyGenerator(req) {
    const email = String(req.body?.email).trim().toLowerCase();
    // ipKeyGenerator é a forma pedida pela biblioteca para tratar endereços IPv6.
    // O espaço separa as duas partes: sem ele, o IP "…2" e o email "5ana@…" davam a chave do IP "…25".
    return `${ipKeyGenerator(req.ip)} ${email}`;
  },
});

module.exports = { limiteGlobal, limiteLogin };
