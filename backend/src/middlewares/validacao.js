// Verifica o corpo do pedido antes de ele chegar à rota.
// Serve para qualquer rota: router.post("/caminho", validar(esquema), ...)
const ErroApp = require("../utils/ErroApp");

// Recebe um esquema do Zod e devolve um middleware que o aplica.
function validar(esquema) {
  return function (req, res, next) {
    // safeParse não lança erro: diz-nos em "success" se correu bem.
    // O "?? {}" trata um pedido sem corpo como um corpo vazio.
    const resultado = esquema.safeParse(req.body ?? {});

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

module.exports = { validar };
