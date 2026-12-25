// Verifica os dados do pedido antes de eles chegarem à rota.
// Serve para qualquer rota: router.post("/caminho", validar(esquema), ...)
const ErroApp = require("../utils/ErroApp");

// Recebe um esquema do Zod e devolve um middleware que o aplica.
// A origem diz onde estão os dados: "body" (corpo) ou "query" (?estado=PENDENTE).
function validar(esquema, origem = "body") {
  return function (req, res, next) {
    // safeParse não lança erro: diz-nos em "success" se correu bem.
    // O "?? {}" trata um pedido sem corpo como um corpo vazio.
    const resultado = esquema.safeParse(req[origem] ?? {});

    if (!resultado.success) {
      // Junta todos os problemas, para o formulário mostrar cada um no seu campo.
      const detalhes = resultado.error.issues.map((problema) => ({
        campo: problema.path.join("."),
        motivo: problema.message,
      }));
      throw new ErroApp(400, "VALIDACAO", "Os dados enviados são inválidos.", detalhes);
    }

    // As rotas usam estes dados, já limpos, e nunca o req.body.
    req.dadosValidados = resultado.data;
    next();
  };
}

// Verifica o :id do endereço e guarda-o como número em req.idValidado.
function validarId(req, res, next) {
  const id = Number(req.params.id);
  // 2147483647 é o maior inteiro que a coluna id aceita no PostgreSQL.
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    throw new ErroApp(400, "VALIDACAO", "O identificador não é válido.");
  }
  req.idValidado = id;
  next();
}

module.exports = { validar, validarId };
