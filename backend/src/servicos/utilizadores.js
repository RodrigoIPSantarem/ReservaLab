// Gestão de utilizadores, só para o ADMIN (a rota é que o garante).
const prisma = require("../db/prisma");
const { paraUtilizadorPublico } = require("../dto/utilizador");
const ErroApp = require("../utils/ErroApp");

// Devolve uma página de utilizadores, por ordem alfabética.
async function listarUtilizadores({ pagina, limite }) {
  const total = await prisma.utilizador.count();
  const utilizadores = await prisma.utilizador.findMany({
    orderBy: [{ nome: "asc" }, { id: "asc" }],
    skip: (pagina - 1) * limite, // salta as páginas anteriores
    take: limite,
  });
  return { dados: utilizadores.map(paraUtilizadorPublico), pagina, limite, total };
}

// Muda o papel de outro utilizador.
async function mudarPapel(admin, id, papel) {
  // Se um ADMIN se despromovesse por engano, podia não sobrar ninguém para gerir o sistema.
  if (id === admin.id) {
    throw new ErroApp(422, "PROPRIO_PAPEL", "Não pode mudar o seu próprio papel.");
  }

  try {
    const utilizador = await prisma.utilizador.update({ where: { id }, data: { papel } });
    return paraUtilizadorPublico(utilizador);
  } catch (erro) {
    // P2025 é o código do Prisma para "não encontrei o que era para alterar".
    if (erro.code === "P2025") {
      throw new ErroApp(404, "NAO_ENCONTRADO", "O utilizador não existe.");
    }
    throw erro;
  }
}

module.exports = { listarUtilizadores, mudarPapel };
