// Protege as rotas.
// exigirAutenticacao: quem és tu? (401 se não soubermos)
// exigirPapel: podes fazer isto? (403 se não puderes)
const jwt = require("jsonwebtoken");
const { jwtSegredo } = require("../config/ambiente");
const { obterUtilizadorAtivo } = require("../servicos/autenticacao");
const ErroApp = require("../utils/ErroApp");

async function exigirAutenticacao(req, res, next) {
  // O cabeçalho chega assim: "Authorization: Bearer eyJhbGci..."
  const cabecalho = req.get("Authorization") || "";
  const [tipo, token] = cabecalho.split(" ");

  if (tipo !== "Bearer" || !token) {
    throw new ErroApp(401, "NAO_AUTENTICADO", "É necessário iniciar sessão.");
  }

  let conteudo;
  try {
    // Confirma a assinatura e a validade. Só aceitamos HS256, para ninguém
    // nos enviar um token que diga usar outro algoritmo, ou nenhum.
    conteudo = jwt.verify(token, jwtSegredo, { algorithms: ["HS256"] });
  } catch {
    throw new ErroApp(401, "NAO_AUTENTICADO", "Token inválido ou expirado.");
  }

  // Fica fora do try de propósito: se a base de dados falhar, a resposta
  // tem de ser 500 e não "token inválido".
  req.utilizador = await obterUtilizadorAtivo(Number(conteudo.sub));
  next();
}

// Usa-se sempre depois da anterior:
// router.post("/", exigirAutenticacao, exigirPapel("ADMIN"), ...)
function exigirPapel(...papeisPermitidos) {
  return function (req, res, next) {
    if (!papeisPermitidos.includes(req.utilizador.papel)) {
      throw new ErroApp(403, "SEM_PERMISSAO", "Não tem permissão para esta operação.");
    }
    next();
  };
}

module.exports = { exigirAutenticacao, exigirPapel };
