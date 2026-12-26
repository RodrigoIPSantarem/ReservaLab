// Escolhe os campos de uma reserva que podem sair numa resposta da API.

// Para o dono da reserva e para o ADMIN.
// Precisa de uma reserva lida com COM_NOMES, que está em servicos/reservas.js.
function paraReservaPublica(reserva) {
  return {
    id: reserva.id,
    recurso: { id: reserva.recurso.id, nome: reserva.recurso.nome },
    utilizador: { id: reserva.utilizador.id, nome: reserva.utilizador.nome },
    inicio: reserva.inicio,
    fim: reserva.fim,
    numPessoas: reserva.numPessoas,
    finalidade: reserva.finalidade,
    estado: reserva.estado,
    motivoRejeicao: reserva.motivoRejeicao,
    decididoEm: reserva.decididoEm,
    canceladoEm: reserva.canceladoEm,
    criadoEm: reserva.criadoEm,
  };
}

// R10: para a grelha pública, que qualquer pessoa vê sem sessão.
// Só diz quando está ocupado, nunca por quem nem para quê.
function paraIntervaloOcupado(reserva) {
  return { inicio: reserva.inicio, fim: reserva.fim };
}

// Para os eventos internos, que podem sair da escola pelos webhooks.
// Da pessoa leva só o id, nunca o nome nem o email.
function paraEventoReserva(reserva) {
  return {
    id: reserva.id,
    recursoId: reserva.recurso.id,
    utilizadorId: reserva.utilizador.id,
    inicio: reserva.inicio,
    fim: reserva.fim,
    estado: reserva.estado,
    motivoRejeicao: reserva.motivoRejeicao,
  };
}

module.exports = { paraReservaPublica, paraIntervaloOcupado, paraEventoReserva };
