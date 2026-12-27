// Escolhe os campos das subscrições e das entregas que podem sair da API.

function paraWebhookPublico(subscricao) {
  return {
    id: subscricao.id,
    url: subscricao.url,
    eventos: subscricao.eventos,
    ativo: subscricao.ativo,
    criadoEm: subscricao.criadoEm,
    // O segredo não está aqui de propósito: só se mostra uma vez, ao criar.
  };
}

function paraEntregaPublica(entrega) {
  return {
    id: entrega.id,
    evento: entrega.evento,
    tentativa: entrega.tentativa,
    sucesso: entrega.sucesso,
    codigoHttp: entrega.codigoHttp,
    erro: entrega.erro,
    payload: entrega.payload,
    criadoEm: entrega.criadoEm,
  };
}

module.exports = { paraWebhookPublico, paraEntregaPublica };
