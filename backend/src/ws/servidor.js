// Servidor WebSocket, em ws://localhost:3000/ws.
// Uma ligação WebSocket fica aberta, por isso a API pode avisar sem ninguém perguntar.
// Só serve para avisar: reservar, cancelar e aprovar faz-se sempre pela API REST.
//
// Não precisa de verificar a origem do pedido, como faz o CORS: a sessão não vem num cookie
// que o browser envie sozinho, vem numa mensagem que só quem tem o token consegue enviar.
const { WebSocketServer, WebSocket } = require("ws");
const { escutar } = require("../eventos/emissor");
const { utilizadorDoToken } = require("../servicos/autenticacao");
const { encontrar } = require("../servicos/recursos");
const { mensagemSchema } = require("../validacao/mensagens");
const ErroApp = require("../utils/ErroApp");

const TAMANHO_MAXIMO = 1024; // 1 kB por mensagem recebida
const MAXIMO_SUBSCRICOES = 10; // recursos que cada ligação pode acompanhar
const MAXIMO_MENSAGENS = 60; // mensagens de cada ligação entre duas rondas
const RONDA = 30 * 1000; // 30 segundos

function enviar(ligacao, tipo, dados) {
  // Entre a ligação cair e nós sabermos passa algum tempo. Enviar nessa altura dava erro.
  if (ligacao.readyState === WebSocket.OPEN) {
    ligacao.send(JSON.stringify({ tipo, ...dados }));
  }
}

// Faz o que a mensagem pede, ou lança um ErroApp.
async function tratarMensagem(ligacao, texto) {
  let conteudo;
  try {
    conteudo = JSON.parse(texto);
  } catch {
    throw new ErroApp(400, "VALIDACAO", "A mensagem não é JSON válido.");
  }

  const resultado = mensagemSchema.safeParse(conteudo);
  if (!resultado.success) {
    throw new ErroApp(400, "VALIDACAO", "A mensagem não é válida.");
  }
  const mensagem = resultado.data;

  if (mensagem.tipo === "autenticar") {
    const utilizador = await utilizadorDoToken(mensagem.token);
    ligacao.utilizadorId = utilizador.id;
  }

  if (mensagem.tipo === "subscrever") {
    if (ligacao.recursos.size >= MAXIMO_SUBSCRICOES) {
      throw new ErroApp(422, "LIMITE_SUBSCRICOES", `O máximo é ${MAXIMO_SUBSCRICOES} recursos por ligação.`);
    }
    await encontrar(mensagem.recursoId); // lança 404 se o recurso não existir
    ligacao.recursos.add(mensagem.recursoId);
    // Confirma, para quem pediu saber que a partir daqui não perde nada.
    enviar(ligacao, "subscrito", { recursoId: mensagem.recursoId });
  }

  if (mensagem.tipo === "anular_subscricao") {
    ligacao.recursos.delete(mensagem.recursoId);
  }
}

// Uma mensagem com problemas recebe um "erro", e a ligação continua aberta.
async function responder(ligacao, texto) {
  try {
    await tratarMensagem(ligacao, texto);
  } catch (erro) {
    if (erro instanceof ErroApp) {
      enviar(ligacao, "erro", { codigo: erro.codigo, mensagem: erro.message });
    } else {
      // Um erro nosso, por exemplo a base de dados em baixo. Os pormenores ficam só no servidor.
      console.error("Erro no WebSocket:", erro.message);
      enviar(ligacao, "erro", { codigo: "ERRO_INTERNO", mensagem: "Ocorreu um erro interno." });
    }
  }
}

// Prepara uma ligação nova. Guarda nela o que precisamos de saber mais tarde.
function aoLigar(ligacao) {
  ligacao.utilizadorId = null; // só se sabe depois de "autenticar"
  ligacao.recursos = new Set(); // os recursos que esta ligação acompanha
  ligacao.viva = true;
  ligacao.mensagens = 0;
  ligacao.fila = Promise.resolve();

  ligacao.on("message", (texto) => {
    ligacao.mensagens++;
    if (ligacao.mensagens > MAXIMO_MENSAGENS) {
      ligacao.close(1008, "Demasiadas mensagens"); // 1008: não cumpriu as regras
      return;
    }
    // Trata uma mensagem de cada vez, pela ordem de chegada.
    ligacao.fila = ligacao.fila.then(() => responder(ligacao, texto));
  });

  ligacao.on("pong", () => {
    ligacao.viva = true;
  });

  // Por exemplo uma mensagem acima de 1 kB: a biblioteca fecha essa ligação e avisa aqui.
  // Sem esta linha, o erro não tinha quem o tratasse e desligava a API.
  ligacao.on("error", (erro) => console.warn("Ligação WebSocket fechada:", erro.message));
}

// Junta o WebSocket ao servidor HTTP da API, para usarem os dois a mesma porta.
function ligarWebSocket(servidorHttp) {
  const servidor = new WebSocketServer({
    server: servidorHttp,
    path: "/ws",
    maxPayload: TAMANHO_MAXIMO,
  });
  servidor.on("connection", aoLigar);

  // R10: quem acompanha este recurso fica a saber que um horário mudou, mas nunca de quem é.
  function avisarOcupacao({ recursoId, inicio, fim }, ocupado) {
    for (const ligacao of servidor.clients) {
      if (ligacao.recursos.has(recursoId)) {
        enviar(ligacao, "ocupacao.atualizada", { recursoId, inicio, fim, ocupado });
      }
    }
  }

  // Só o dono da reserva recebe a decisão, em todos os separadores que tiver abertos.
  function avisarDono({ id, utilizadorId, estado, motivoRejeicao }) {
    for (const ligacao of servidor.clients) {
      if (ligacao.utilizadorId === utilizadorId) {
        // Numa reserva aprovada não há motivo. Com undefined, o JSON deixa o campo de fora.
        const motivo = motivoRejeicao ?? undefined;
        enviar(ligacao, "reserva.decidida", { reservaId: id, estado, motivoRejeicao: motivo });
      }
    }
  }

  escutar("reserva.criada", (dados) => avisarOcupacao(dados, true));
  escutar("reserva.cancelada", (dados) => avisarOcupacao(dados, false));
  // Aprovar não muda a ocupação, porque o pedido pendente já ocupava o horário.
  escutar("reserva.aprovada", avisarDono);
  escutar("reserva.rejeitada", (dados) => {
    avisarOcupacao(dados, false);
    avisarDono(dados);
  });

  // De 30 em 30 segundos pergunta a cada ligação se ainda lá está ("ping").
  // Quem não respondeu ("pong") desde a última ronda é desligado, por exemplo um portátil fechado.
  const rondas = setInterval(() => {
    for (const ligacao of servidor.clients) {
      if (!ligacao.viva) {
        ligacao.terminate();
        continue;
      }
      ligacao.viva = false;
      ligacao.mensagens = 0;
      ligacao.ping();
    }
  }, RONDA);
  servidorHttp.on("close", () => clearInterval(rondas));
}

module.exports = { ligarWebSocket };
