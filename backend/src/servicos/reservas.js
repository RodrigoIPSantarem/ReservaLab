// Regras das reservas (R1 a R8 e R10 a R12 do README).
// Não conhece o Express: recebe dados e devolve dados, ou lança um ErroApp.
const { setTimeout: esperar } = require("node:timers/promises");
const prisma = require("../db/prisma");
const { validarIntervalo, HORA } = require("../utils/datas");
const { paraReservaPublica, paraIntervaloOcupado, paraEventoReserva } = require("../dto/reserva");
const { emitir } = require("../eventos/emissor");
const ErroApp = require("../utils/ErroApp");

// Só estes estados ocupam o recurso. Uma reserva rejeitada ou cancelada liberta o horário.
const ESTADOS_ATIVOS = ["PENDENTE", "APROVADA"];

// R3: máximo de reservas ativas no futuro, por papel.
const LIMITE_POR_PAPEL = { ESTUDANTE: 2, DOCENTE: 10 };

// Diz ao Prisma para trazer também o nome do recurso e do dono.
const COM_NOMES = {
  recurso: { select: { id: true, nome: true } },
  utilizador: { select: { id: true, nome: true } },
};

// Corre várias operações como se fossem uma só: ou ficam todas, ou nenhuma.
// "Serializable" faz o PostgreSQL garantir que o resultado é o mesmo que se os pedidos
// tivessem vindo um de cada vez. Quando não consegue, cancela um deles com o erro P2034,
// e nós repetimos: à segunda, esse pedido já vê a reserva do outro.
async function emTransacao(trabalho) {
  for (let tentativa = 1; tentativa <= 5; tentativa++) {
    try {
      return await prisma.$transaction(trabalho, { isolationLevel: "Serializable" });
    } catch (erro) {
      if (erro.code !== "P2034") throw erro;
      // Espera um tempo ao acaso (até 100 ms), para os pedidos não voltarem a chocar todos juntos.
      await esperar(Math.random() * 100);
    }
  }
  throw new ErroApp(409, "CONFLITO_HORARIO", "Há muitos pedidos para este horário. Tente de novo.");
}

// R2: lança 409 se já houver uma reserva ativa que toque neste horário.
// O "tx" é a transação onde corre. Também serve para voltar a verificar ao aprovar (R8).
async function verificarSobreposicao(tx, { recursoId, inicio, fim, ignorarId }) {
  const outra = await tx.reserva.findFirst({
    where: {
      recursoId,
      estado: { in: ESTADOS_ATIVOS },
      // Usa-se "menor" e não "menor ou igual", para uma reserva poder começar
      // exatamente quando a anterior acaba.
      inicio: { lt: fim },
      fim: { gt: inicio },
      // Ao aprovar, a própria reserva não conta como conflito.
      id: { not: ignorarId },
    },
  });
  if (outra) {
    throw new ErroApp(409, "CONFLITO_HORARIO", "Já existe uma reserva neste horário.");
  }
}

// Cria uma reserva para o utilizador da sessão.
async function criarReserva(utilizador, { recursoId, inicio, fim, numPessoas, finalidade }) {
  // R1: o horário é válido?
  validarIntervalo(inicio, fim);

  const recurso = await prisma.recurso.findUnique({ where: { id: recursoId } });
  if (!recurso) {
    throw new ErroApp(404, "NAO_ENCONTRADO", "O recurso não existe.");
  }

  // R5: um recurso desativado não aceita reservas novas.
  if (!recurso.ativo) {
    throw new ErroApp(422, "RECURSO_INATIVO", "Este recurso não está disponível para reserva.");
  }

  // R4: numa sala, as pessoas têm de caber. Num equipamento, este número não interessa.
  const eSala = recurso.tipo === "SALA";
  if (eSala && !numPessoas) {
    throw new ErroApp(400, "VALIDACAO", "Os dados enviados são inválidos.", [
      { campo: "numPessoas", motivo: "Indique quantas pessoas vão usar a sala." },
    ]);
  }
  if (eSala && numPessoas > recurso.capacidade) {
    throw new ErroApp(422, "CAPACIDADE_EXCEDIDA", `Esta sala tem lugar para ${recurso.capacidade} pessoas.`);
  }

  // R6: só fica à espera de aprovação quando é um estudante num recurso que a exige.
  const precisaAprovacao = utilizador.papel === "ESTUDANTE" && recurso.requerAprovacao;

  // As verificações R2 e R3 e a criação vão na mesma transação. Se fossem separadas,
  // dois pedidos ao mesmo tempo podiam ver ambos o horário livre e ficar os dois com ele.
  const reserva = await emTransacao(async (tx) => {
    await verificarSobreposicao(tx, { recursoId, inicio, fim });

    // R3: as passadas não contam, porque já não ocupam nada.
    const ativas = await tx.reserva.count({
      where: { utilizadorId: utilizador.id, estado: { in: ESTADOS_ATIVOS }, inicio: { gt: new Date() } },
    });
    const limite = LIMITE_POR_PAPEL[utilizador.papel];
    if (ativas >= limite) {
      throw new ErroApp(422, "LIMITE_RESERVAS", `Só pode ter ${limite} reservas ativas ao mesmo tempo.`);
    }

    return tx.reserva.create({
      data: {
        recursoId,
        // O dono vem sempre da sessão. Se viesse no pedido, dava para reservar em nome de outro.
        utilizadorId: utilizador.id,
        inicio,
        fim,
        numPessoas: eSala ? numPessoas : null,
        finalidade,
        estado: precisaAprovacao ? "PENDENTE" : "APROVADA",
      },
      include: COM_NOMES,
    });
  });

  emitir("reserva.criada", paraEventoReserva(reserva));
  return paraReservaPublica(reserva);
}

// Filtro usado em todas as consultas: o ADMIN vê tudo, os outros só o que é seu.
function soAsSuas(utilizador) {
  return utilizador.papel === "ADMIN" ? {} : { utilizadorId: utilizador.id };
}

// Devolve uma página de reservas, das mais recentes para as mais antigas.
async function listarReservas(utilizador, { estado, recursoId, pagina, limite }) {
  // Um filtro que não veio no pedido fica undefined, e o Prisma ignora-o.
  const where = { ...soAsSuas(utilizador), estado, recursoId };

  const total = await prisma.reserva.count({ where });
  const reservas = await prisma.reserva.findMany({
    where,
    include: COM_NOMES,
    orderBy: [{ inicio: "desc" }, { id: "desc" }],
    skip: (pagina - 1) * limite, // salta as páginas anteriores
    take: limite,
  });

  return { dados: reservas.map(paraReservaPublica), pagina, limite, total };
}

// R11: uma reserva de outra pessoa dá 404, como se não existisse.
// Um 403 confirmava que ela existe.
async function obterReserva(utilizador, id) {
  const reserva = await prisma.reserva.findFirst({
    where: { id, ...soAsSuas(utilizador) },
    include: COM_NOMES,
  });
  if (!reserva) {
    throw new ErroApp(404, "NAO_ENCONTRADO", "A reserva não existe.");
  }
  return paraReservaPublica(reserva);
}

// R7: o dono cancela até 1 hora antes. O ADMIN pode sempre.
async function cancelarReserva(utilizador, id) {
  // Reaproveita a regra do 404 para reservas de outras pessoas.
  const reserva = await obterReserva(utilizador, id);

  const faltaPouco = reserva.inicio - new Date() < HORA;
  if (utilizador.papel !== "ADMIN" && faltaPouco) {
    throw new ErroApp(422, "PRAZO_CANCELAMENTO", "Só pode cancelar até 1 hora antes do início.");
  }

  // Verifica o estado e altera-o na mesma instrução. Assim, se o ADMIN rejeitar a reserva
  // no mesmo instante, não ficamos a escrever por cima da decisão dele.
  const resultado = await prisma.reserva.updateMany({
    where: { id, estado: { in: ESTADOS_ATIVOS } },
    data: { estado: "CANCELADA", canceladoEm: new Date() },
  });
  if (resultado.count === 0) {
    throw new ErroApp(422, "ESTADO_INVALIDO", "Esta reserva já foi cancelada ou rejeitada.");
  }

  const cancelada = await obterReserva(utilizador, id);
  emitir("reserva.cancelada", paraEventoReserva(cancelada));
  return cancelada;
}

// R8: o ADMIN decide um pedido pendente. Serve para aprovar e para rejeitar,
// porque os passos são os mesmos e só muda o estado final.
async function decidirReserva(admin, id, { estado, motivoRejeicao }) {
  const reserva = await emTransacao(async (tx) => {
    const pedido = await tx.reserva.findUnique({ where: { id } });
    if (!pedido) {
      throw new ErroApp(404, "NAO_ENCONTRADO", "A reserva não existe.");
    }
    if (pedido.estado !== "PENDENTE") {
      throw new ErroApp(422, "ESTADO_INVALIDO", "Só se pode decidir uma reserva pendente.");
    }

    if (estado === "APROVADA") {
      const { recursoId, inicio, fim } = pedido;
      // Entre a hora do pedido e a rejeição automática (R12) pode passar até um minuto.
      if (inicio <= new Date()) {
        throw new ErroApp(422, "PRAZO_APROVACAO", "A hora deste pedido já passou.");
      }
      // Confirma outra vez que o horário está livre (R2).
      await verificarSobreposicao(tx, { recursoId, inicio, fim, ignorarId: id });
    }

    return tx.reserva.update({
      where: { id },
      // Guarda também quem decidiu e quando, para se poder saber mais tarde.
      data: { estado, motivoRejeicao, decididoPorId: admin.id, decididoEm: new Date() },
      include: COM_NOMES,
    });
  });

  // Fica registado no servidor. O motivo não, porque pode falar de uma pessoa.
  console.log(`Reserva ${id} ${estado} pelo utilizador ${admin.id}`);

  emitir(estado === "APROVADA" ? "reserva.aprovada" : "reserva.rejeitada", paraEventoReserva(reserva));
  return paraReservaPublica(reserva);
}

function aprovarReserva(admin, id) {
  return decidirReserva(admin, id, { estado: "APROVADA" });
}

function rejeitarReserva(admin, id, motivo) {
  return decidirReserva(admin, id, { estado: "REJEITADA", motivoRejeicao: motivo });
}

// R12: um pedido que ninguém decidiu antes da hora fica rejeitado sozinho.
// Corre de minuto a minuto (ver servidor.js).
async function rejeitarForaDePrazo() {
  // Procura e altera na mesma instrução. Assim, se o ADMIN decidir um pedido no mesmo
  // instante, não ficamos a escrever por cima da decisão dele.
  const rejeitadas = await prisma.reserva.updateManyAndReturn({
    where: { estado: "PENDENTE", inicio: { lte: new Date() } },
    data: {
      estado: "REJEITADA",
      motivoRejeicao: "O pedido não foi decidido a tempo.",
      // O decididoPorId fica vazio: é assim que se sabe que não foi uma pessoa.
      decididoEm: new Date(),
    },
    include: COM_NOMES,
  });
  for (const reserva of rejeitadas) {
    console.log(`Reserva ${reserva.id} REJEITADA por passar da hora`);
    emitir("reserva.rejeitada", paraEventoReserva(reserva));
  }
}

// Horários ocupados de um recurso, para a grelha semanal.
async function listarOcupacao(recursoId, { de, ate }) {
  const recurso = await prisma.recurso.findUnique({ where: { id: recursoId } });
  if (!recurso) {
    throw new ErroApp(404, "NAO_ENCONTRADO", "O recurso não existe.");
  }

  const reservas = await prisma.reserva.findMany({
    // A mesma condição da sobreposição: tudo o que toque neste período.
    where: { recursoId, estado: { in: ESTADOS_ATIVOS }, inicio: { lt: ate }, fim: { gt: de } },
    orderBy: { inicio: "asc" },
  });
  return { dados: reservas.map(paraIntervaloOcupado) };
}

module.exports = {
  criarReserva,
  listarReservas,
  obterReserva,
  cancelarReserva,
  aprovarReserva,
  rejeitarReserva,
  rejeitarForaDePrazo,
  listarOcupacao,
};
