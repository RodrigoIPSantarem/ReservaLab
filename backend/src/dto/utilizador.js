// DTO = os dados que podem sair numa resposta da API.
// Aqui escolhemos, um a um, os campos do utilizador que mostramos.

function paraUtilizadorPublico(utilizador) {
  return {
    id: utilizador.id,
    nome: utilizador.nome,
    email: utilizador.email,
    papel: utilizador.papel,
    // O passwordHash não está aqui de propósito: nunca pode sair da API.
  };
}

module.exports = { paraUtilizadorPublico };
