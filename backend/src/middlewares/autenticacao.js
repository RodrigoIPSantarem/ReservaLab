// Protege as rotas.
// exigirAutenticacao: quem és tu? (401 se não soubermos)
// exigirPapel: podes fazer isto? (403 se não puderes)
const { utilizadorDoToken } = require("../servicos/autenticacao");
const ErroApp = require("../utils/ErroApp");

async function exigirAutenticacao(req, res, next) {
  // O cabeçalho chega assim: "Authorization: Bearer eyJhbGci..."
  const cabecalho = req.get("Authorization") || "";
  const [tipo, token] = cabecalho.split(" ");

  if (tipo !== "Bearer" || !token) {
    throw new ErroApp(401, "NAO_AUTENTICADO", "É necessário iniciar sessão.");
  }

  req.utilizador = await utilizadorDoToken(token);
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
