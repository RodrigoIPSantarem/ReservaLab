const prisma = require("../db/prisma");
const { emitir } = require("../eventos/emissor");
const ErroApp = require("../utils/ErroApp");

async function nomeRepetido(id, nome) {
  //Aceita IDs não positivos, uma vez que a função criar utiliza o ID 0
  const orecurso = await prisma.recurso.findFirst({
    where: {
      nome: {
        equals: literal(nome.trim()),
        mode: 'insensitive' //O mesmo que o .toLowerCase()
      },
      NOT: {
        id: id
      }
    }
  });
  if (orecurso) throw new ErroApp(409, "CONFLITO", "Já existe um recurso com o mesmo nome.");
}

function validarCapacidade(tipo, capacidade) {
  if (tipo=="SALA" && capacidade===null) {
    throw new ErroApp(400, "VALIDACAO", "A capacidade da sala tem de ter um número inteiro.");
  }
  if (tipo=="EQUIPAMENTO" && capacidade!=null) {
    throw new ErroApp(400, "VALIDACAO", "Os equipamentos não precisam de capacidade.");
  }
}

async function listar({tipo, pesquisa, pagina=1, limite=20}) {
  const where={};
  if (tipo) where.tipo=tipo;
  if (pesquisa) where.nome = { contains: literal(pesquisa.trim()), mode: "insensitive" };
  const dados = await prisma.recurso.findMany({ where, skip: (pagina - 1) * limite, take: limite, orderBy: { nome: "asc" } });
  const total = await prisma.recurso.count({ where });
  return { dados, pagina, limite, total }
}

async function encontrar(id) {
  const idNumero=Number(id);
  if (!Number.isInteger(idNumero)||idNumero<=0) {
    throw new ErroApp(400, "VALIDACAO", "O ID tem de ser um número positivo.");
  }
  const orecurso = await prisma.recurso.findUnique({ where: { id: idNumero } });
  if (!orecurso) throw new ErroApp(404, "NAO_ENCONTRADO", `Não existe nenhum recurso com ID ${idNumero}.`);
  return orecurso;
}

async function criar({ nome, tipo, descricao=null, localizacao=null, capacidade=null, requerAprovacao=false, ativo=true }) {
  await nomeRepetido(0, nome);
  validarCapacidade(tipo, capacidade);
  try {
    return await prisma.recurso.create({
      data: { nome, tipo, descricao, localizacao, capacidade, requerAprovacao, ativo },
    });
  } catch (erro) {
    if (erro.code === "P2002") {
      throw new ErroApp(409, "CONFLITO", "Já existe um recurso com o mesmo nome.");
    }
    throw erro;
  }
}

async function atualizar(id, dados) {
  const recurso=await encontrar(id);
  if (Object.keys(dados).length === 0) {
    throw new ErroApp(400, "VALIDACAO", "Tem de haver pelo menos um valor.");
  }
  if (dados.nome) await nomeRepetido(recurso.id, dados.nome);
  validarCapacidade(recurso.tipo, dados.capacidade);
  try {
    const atualizado = await prisma.recurso.update({
      where: { id: recurso.id },
      data: dados,
    });
    // Só avisa quando passa de ativo a inativo, e não a cada alteração.
    if (recurso.ativo && !atualizado.ativo) {
      emitir("recurso.desativado", { id: atualizado.id, nome: atualizado.nome });
    }
    return atualizado;
  } catch (erro) {
    if (erro.code === "P2002") {
      throw new ErroApp(409, "CONFLITO", "Já existe um recurso com o mesmo nome.");
    }
    throw erro;
  }
}

async function remover(id) {
  const recurso=await encontrar(id);
  if (await prisma.reserva.findFirst({ where: { recursoId: recurso.id, estado: { in: ["PENDENTE", "APROVADA"] }, fim: { gt: new Date() } } })) throw new ErroApp(409, "RECURSO_COM_RESERVAS", "Ainda existem reservas para este recurso.");
  try {
    await prisma.recurso.delete({ where: { id: recurso.id } });
    return {};
  } catch (erro) {
    if (erro.code === "P2003") {
      throw new ErroApp(409, "RECURSO_COM_RESERVAS", "Ainda existem reservas para este recurso.");
    }
    if (erro.code === "P2025") {
      throw new ErroApp(404, "NAO_ENCONTRADO", "O recurso já foi removido.");
    }
    throw erro;
  }
}
// Na comparação sem distinguir maiúsculas, o Prisma usa o ILIKE, onde % e _ são curingas.
// A barra antes deles faz com que sejam procurados como texto.
function literal(texto) {
  return texto.replace(/[\\%_]/g, "\\$&");
}

module.exports={ listar, encontrar, criar, atualizar, remover }
