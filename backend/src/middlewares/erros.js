// Centraliza os erros para todas as rotas devolverem o formato JSON do README.
// Usa ErroApp nos erros conhecidos e esconde detalhes internos nos erros 500.
const ErroApp = require("../utils/ErroApp");

// Envia todos os erros no formato comum definido no README.
function responderErro(res, estado, codigo, mensagem, detalhes) {
  return res.status(estado).json({
    erro: {
      codigo,
      mensagem,
      // JSON.stringify omite esta propriedade quando detalhes é undefined.
      detalhes,
    },
  });
}

// Transforma pedidos sem uma rota correspondente num erro 404 comum.
function naoEncontrado(req, res, next) {
  next(new ErroApp(404, "NAO_ENCONTRADO", "O recurso pedido não foi encontrado."));
}

// Centraliza a conversão de erros em respostas HTTP com o formato do projeto.
function tratarErros(erro, req, res, next) {
  // Se a resposta já começou, o Express tem de continuar a tratar do erro.
  if (res.headersSent) {
    return next(erro);
  }

  // Erros conhecidos da aplicação já trazem o estado, código e mensagem certos.
  if (erro instanceof ErroApp) {
    return responderErro(
      res,
      erro.estado,
      erro.codigo,
      erro.message,
      erro.detalhes
    );
  }

  // O parser do Express encontrou JSON malformado no corpo do pedido.
  if (erro.type === "entity.parse.failed") {
    return responderErro(
      res,
      400,
      "VALIDACAO",
      "O corpo do pedido contém JSON inválido."
    );
  }

  // O corpo ultrapassou o limite configurado no parser JSON.
  if (erro.type === "entity.too.large") {
    return responderErro(
      res,
      413,
      "CORPO_DEMASIADO_GRANDE",
      "O corpo do pedido é demasiado grande."
    );
  }

  // O Express também recusa endereços, charsets e compressões inválidos. A culpa é do pedido.
  if (erro.status >= 400 && erro.status < 500) {
    return responderErro(res, erro.status, "VALIDACAO", "O pedido não é válido.");
  }

  // Regista o erro completo no servidor, mas não revela detalhes ao cliente.
  console.error(erro);
  return responderErro(res, 500, "ERRO_INTERNO", "Ocorreu um erro interno.");
}

module.exports = {
  naoEncontrado,
  tratarErros,
};
