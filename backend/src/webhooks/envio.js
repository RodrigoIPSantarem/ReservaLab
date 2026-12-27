// Envia os webhooks: avisa outros sistemas, por HTTP, quando acontece alguma coisa no ReservaLab.
// Escuta os eventos internos, como os WebSockets. A diferença é quem recebe: o WebSocket avisa
// um browser com a página aberta, o webhook avisa outro servidor, que nos deu o seu endereço.
//
// Quem pediu a alteração não espera por isto: a resposta da API sai logo.
const { createHmac, randomUUID } = require("node:crypto");
const { setTimeout: esperar } = require("node:timers/promises");
const prisma = require("../db/prisma");
const { escutar } = require("../eventos/emissor");

// Os eventos que se podem subscrever.
const EVENTOS = [
  "reserva.criada",
  "reserva.aprovada",
  "reserva.rejeitada",
  "reserva.cancelada",
  "recurso.desativado",
];

const LIMITE_RESPOSTA = 5000; // 5 segundos para o outro sistema responder
const ESPERAS = [1000, 5000]; // antes da 2.ª e da 3.ª tentativa
const MAXIMO_TENTATIVAS = ESPERAS.length + 1;

// A assinatura prova duas coisas a quem recebe: que fomos nós e que ninguém mexeu no corpo.
// Só quem tem o segredo consegue chegar ao mesmo resultado.
function assinar(segredo, corpo) {
  return createHmac("sha256", segredo).update(corpo).digest("hex");
}

// Faz um pedido e diz como correu. Nunca lança erro: uma falha também é um resultado a registar.
async function enviarPedido(subscricao, entrega) {
  // Assina-se exatamente o texto que segue no pedido. Se mudasse um espaço, já não conferia.
  const corpo = JSON.stringify(entrega);
  try {
    const resposta = await fetch(subscricao.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-ReservaLab-Evento": entrega.evento,
        "X-ReservaLab-Entrega": entrega.id,
        "X-ReservaLab-Assinatura": assinar(subscricao.segredo, corpo),
      },
      body: corpo,
      // Não segue redirecionamentos. Senão, um endereço permitido podia mandar-nos para um proibido.
      redirect: "manual",
      signal: AbortSignal.timeout(LIMITE_RESPOSTA),
    });
    // Só interessa o código. Deita fora o corpo da resposta, para libertar a ligação.
    await resposta.body?.cancel();
    const erro = resposta.ok ? null : `Respondeu ${resposta.status}.`;
    return { codigoHttp: resposta.status, sucesso: resposta.ok, erro };
  } catch (erro) {
    const demorou = erro.name === "TimeoutError";
    return {
      codigoHttp: null,
      sucesso: false,
      erro: demorou ? "Não respondeu em 5 segundos." : "Não foi possível ligar.",
    };
  }
}

// Entrega um evento a uma subscrição: até 3 tentativas, todas registadas na base de dados.
async function entregar(subscricao, entrega) {
  try {
    for (let tentativa = 1; tentativa <= MAXIMO_TENTATIVAS; tentativa++) {
      if (tentativa > 1) {
        await esperar(ESPERAS[tentativa - 2]);
        // Entretanto o ADMIN pode ter apagado a subscrição. Nesse caso já não se insiste.
        const existe = await prisma.webhookSubscricao.count({ where: { id: subscricao.id } });
        if (!existe) return;
      }

      const resultado = await enviarPedido(subscricao, entrega);
      await prisma.webhookEntrega.create({
        data: {
          subscricaoId: subscricao.id,
          evento: entrega.evento,
          payload: entrega,
          tentativa,
          ...resultado,
        },
      });
      if (resultado.sucesso) return;
    }
    console.warn(`Webhook ${subscricao.id}: ${entrega.evento} falhou ${MAXIMO_TENTATIVAS} vezes.`);
  } catch (erro) {
    // Por exemplo a base de dados em baixo. Ninguém está à espera desta função,
    // por isso um erro que saísse daqui não tinha quem o tratasse.
    console.error("Erro a entregar um webhook:", erro.message);
  }
}

// O que segue no corpo do pedido. O id é o mesmo nas várias tentativas,
// para quem recebe perceber que é uma repetição e não um evento novo.
function criarEntrega(evento, dados) {
  return { id: randomUUID(), evento, ocorridoEm: new Date().toISOString(), dados };
}

// Avisa todos os sistemas que subscreveram este evento.
async function avisarSubscritores(evento, dados) {
  const subscricoes = await prisma.webhookSubscricao.findMany({
    where: { ativo: true, eventos: { has: evento } },
  });
  // Envia para todos ao mesmo tempo. Um sistema lento não atrasa os outros.
  await Promise.all(subscricoes.map((uma) => entregar(uma, criarEntrega(evento, dados))));
}

// Chama-se uma vez, no arranque da API.
function ligarWebhooks() {
  for (const evento of EVENTOS) {
    escutar(evento, (dados) => avisarSubscritores(evento, dados));
  }
}

module.exports = { EVENTOS, ligarWebhooks, entregar, criarEntrega };
