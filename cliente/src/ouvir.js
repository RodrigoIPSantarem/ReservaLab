// Comando "ouvir": mostra ao vivo as mudanças de um recurso, por WebSockets.
// Em vez de perguntar "mudou alguma coisa?" de minuto a minuto, a API avisa.
// Usa o WebSocket que já vem com o Node 22 ou superior.
const { lerToken } = require("./sessao");
const { emLisboa } = require("./datas");
const { lerId } = require("./comandos");

const URL_WS = process.env.RESERVALAB_WS_URL || "ws://localhost:3000/ws";
const ESPERA = 3000; // tempo até voltar a tentar ligar, em milissegundos

// Transforma cada mensagem da API numa frase.
function descrever(mensagem) {
  switch (mensagem.tipo) {
    case "ocupacao.atualizada": {
      const inicio = emLisboa(mensagem.inicio);
      const estado = mensagem.ocupado ? "ficou ocupado" : "ficou livre";
      return `${inicio.dia} ${inicio.hora}-${emLisboa(mensagem.fim).hora} ${estado}`;
    }
    case "reserva.decidida": {
      const motivo = mensagem.motivoRejeicao ? ` Motivo: ${mensagem.motivoRejeicao}` : "";
      return `A sua reserva ${mensagem.reservaId} ficou ${mensagem.estado}.${motivo}`;
    }
    case "erro":
      return `Erro: ${mensagem.mensagem}`;
    default:
      return null; // um tipo novo que este cliente ainda não conhece
  }
}

function ligar(recursoId) {
  const ligacao = new WebSocket(URL_WS);
  const enviar = (dados) => ligacao.send(JSON.stringify(dados));

  ligacao.addEventListener("open", () => {
    // O token vai numa mensagem e não no endereço, porque os endereços ficam nos registos.
    const token = lerToken();
    if (token) enviar({ tipo: "autenticar", token });
    enviar({ tipo: "subscrever", recursoId });
    console.log(`A ouvir o recurso ${recursoId}. Ctrl+C para sair.`);
  });

  ligacao.addEventListener("message", (evento) => {
    const frase = descrever(JSON.parse(evento.data));
    if (frase) console.log(`[${emLisboa(new Date()).hora}] ${frase}`);
  });

  // O "close" acontece quando a ligação cai e também quando nem chega a abrir.
  ligacao.addEventListener("close", () => {
    console.log("Ligação perdida, a tentar de novo...");
    setTimeout(() => ligar(recursoId), ESPERA);
  });
}

async function ouvir(valores) {
  ligar(lerId(valores));
}

module.exports = { ouvir };
