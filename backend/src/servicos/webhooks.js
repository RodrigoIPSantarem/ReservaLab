// Gestão das subscrições de webhooks, só para o ADMIN (a rota é que o garante).
// O envio propriamente dito está em webhooks/envio.js.
const { randomBytes } = require("node:crypto");
const prisma = require("../db/prisma");
const { paraWebhookPublico, paraEntregaPublica } = require("../dto/webhook");
const { criarEntrega, entregar } = require("../webhooks/envio");
const ErroApp = require("../utils/ErroApp");

const MAXIMO_ENTREGAS = 50;

async function encontrarWebhook(id) {
  const subscricao = await prisma.webhookSubscricao.findUnique({ where: { id } });
  if (!subscricao) {
    throw new ErroApp(404, "NAO_ENCONTRADO", "A subscrição não existe.");
  }
  return subscricao;
}

async function listarWebhooks({ pagina, limite }) {
  const total = await prisma.webhookSubscricao.count();
  const subscricoes = await prisma.webhookSubscricao.findMany({
    orderBy: { id: "asc" },
    skip: (pagina - 1) * limite, // salta as páginas anteriores
    take: limite,
  });
  return { dados: subscricoes.map(paraWebhookPublico), pagina, limite, total };
}

async function criarWebhook(admin, { url, eventos }) {
  // O segredo é gerado por nós, para nunca ser curto nem fácil de adivinhar.
  // Ao contrário de uma palavra-passe, não se guarda em hash: é preciso para assinar cada envio.
  const segredo = randomBytes(32).toString("hex");
  const subscricao = await prisma.webhookSubscricao.create({
    data: { url, eventos, segredo, criadoPorId: admin.id },
  });
  // É a única resposta em que o segredo aparece.
  return { ...paraWebhookPublico(subscricao), segredo };
}

// As entregas desta subscrição apagam-se com ela (onDelete: Cascade, no schema.prisma).
async function removerWebhook(id) {
  const { count } = await prisma.webhookSubscricao.deleteMany({ where: { id } });
  if (count === 0) {
    throw new ErroApp(404, "NAO_ENCONTRADO", "A subscrição não existe.");
  }
}

// Envia um evento "ping", para confirmar que o outro sistema está a receber.
async function testarWebhook(id) {
  const subscricao = await encontrarWebhook(id);
  const entrega = criarEntrega("ping", { mensagem: "Teste do ReservaLab" });
  // Sem await de propósito: responde já, e o envio continua em segundo plano.
  entregar(subscricao, entrega);
  return { entregaId: entrega.id };
}

// As tentativas mais recentes primeiro.
async function listarEntregas(id) {
  await encontrarWebhook(id);
  const entregas = await prisma.webhookEntrega.findMany({
    where: { subscricaoId: id },
    orderBy: { id: "desc" },
    take: MAXIMO_ENTREGAS,
  });
  return { dados: entregas.map(paraEntregaPublica) };
}

module.exports = { listarWebhooks, criarWebhook, removerWebhook, testarWebhook, listarEntregas };
