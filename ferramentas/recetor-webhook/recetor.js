// Recetor de webhooks para a demonstração. Faz de sistema externo, por exemplo o calendário da escola.
// É um programa à parte: não usa nada do backend e só conhece o que está escrito no README.
//
// Uso: node recetor.js --segredo <segredo dado pela API> [--falhar 2] [--porta 4000]
//   --falhar N   responde 500 aos primeiros N pedidos, para se verem as novas tentativas
const http = require("node:http");
const { createHmac, timingSafeEqual } = require("node:crypto");
const { parseArgs } = require("node:util");

const { values: opcoes } = parseArgs({
  options: {
    segredo: { type: "string" },
    falhar: { type: "string", default: "0" },
    porta: { type: "string", default: "4000" },
  },
});

if (!opcoes.segredo) {
  console.error("Falta o segredo. Uso: node recetor.js --segredo <segredo> [--falhar 2] [--porta 4000]");
  process.exit(1);
}

let falhasPorDar = Number(opcoes.falhar);
const recebidas = new Set(); // ids das entregas já tratadas

// Faz a mesma conta que o ReservaLab fez e compara os resultados.
function assinaturaValida(corpo, assinatura = "") {
  const esperada = createHmac("sha256", opcoes.segredo).update(corpo).digest();
  const recebida = Buffer.from(assinatura, "hex");
  // timingSafeEqual demora sempre o mesmo. Com ===, o tempo de resposta dava pistas a quem
  // tentasse adivinhar a assinatura. Exige tamanhos iguais, por isso compara-se isso primeiro.
  return recebida.length === esperada.length && timingSafeEqual(recebida, esperada);
}

// Trata um pedido e devolve o código HTTP da resposta.
function tratar(req, corpo) {
  // Primeiro a assinatura. Antes dela não se pode confiar em nada do que vem no pedido.
  if (!assinaturaValida(corpo, req.headers["x-reservalab-assinatura"])) {
    console.log("RECUSADO   assinatura inválida");
    return 401;
  }

  const { id, evento, dados } = JSON.parse(corpo);
  if (falhasPorDar > 0) {
    falhasPorDar--;
    console.log(`A FALHAR   ${evento} (${id}): respondi 500 de propósito`);
    return 500;
  }

  // Se a nossa resposta se perder pelo caminho, o ReservaLab envia outra vez o mesmo id.
  // Responde-se 200 na mesma, mas não se faz o trabalho duas vezes.
  if (recebidas.has(id)) {
    console.log(`REPETIDO   ${evento} (${id}): ignorado`);
    return 200;
  }
  recebidas.add(id);
  console.log(`RECEBIDO   ${evento} (${id}): assinatura válida`);
  console.log(dados);
  return 200;
}

const servidor = http.createServer(async (req, res) => {
  if (req.method !== "POST" || req.url !== "/webhook") {
    return res.writeHead(404).end();
  }
  // Junta os bocados do corpo. Tem de ser o texto original, porque foi esse que foi assinado.
  const bocados = [];
  try {
    for await (const bocado of req) bocados.push(bocado);
  } catch {
    return; // a ligação caiu a meio: não há a quem responder
  }
  res.writeHead(tratar(req, Buffer.concat(bocados))).end();
});

// Só aceita ligações deste computador.
servidor.listen(Number(opcoes.porta), "127.0.0.1", () => {
  console.log(`Recetor à escuta em http://localhost:${opcoes.porta}/webhook`);
});
