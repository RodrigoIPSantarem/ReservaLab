// Avisos internos da API: "aconteceu isto a uma reserva".
// O serviço das reservas emite o aviso. Os WebSockets e os webhooks escutam-no.
// Assim o serviço não precisa de saber que eles existem, e dá para testar cada parte à parte.
//
// Nomes: reserva.criada, reserva.aprovada, reserva.rejeitada, reserva.cancelada, recurso.desativado
// Para escutar: escutar("reserva.criada", (dados) => { ... });
// Nas reservas, os dados são os da função paraEventoReserva, em dto/reserva.js.
const { EventEmitter } = require("node:events");

// Com captureRejections, um erro dentro de uma função async de quem escuta vai para o "error"
// em baixo. Sem isto, um webhook que falhasse podia desligar a API inteira.
const emissor = new EventEmitter({ captureRejections: true });
emissor.on("error", (erro) => console.error("Erro a tratar um evento:", erro.message));

// Avisa quem estiver a escutar. Chama-se só depois de a base de dados confirmar a alteração,
// para nunca anunciar uma coisa que afinal não ficou gravada.
function emitir(nome, dados) {
  try {
    emissor.emit(nome, dados);
  } catch (erro) {
    // A reserva já está gravada. Um problema no aviso não pode fazer o pedido falhar.
    console.error(`Erro a tratar o evento ${nome}:`, erro.message);
  }
}

function escutar(nome, funcao) {
  emissor.on(nome, funcao);
}

module.exports = { emitir, escutar };
