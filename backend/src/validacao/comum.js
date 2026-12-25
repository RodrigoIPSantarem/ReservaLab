// Peças de validação usadas por várias listas da API (reservas, utilizadores, recursos).
const { z } = require("zod");

// Paginação: ?pagina=2&limite=20
// O que vem no endereço chega sempre como texto. O "coerce" converte-o para número.
// O limite máximo evita que alguém peça a tabela inteira de uma vez.
const paginacao = {
  pagina: z.coerce.number().int("A página não é válida.").min(1, "A página começa em 1.").default(1),
  limite: z.coerce
    .number()
    .int("O limite não é válido.")
    .min(1, "O limite é entre 1 e 50.")
    .max(50, "O limite é entre 1 e 50.")
    .default(20),
};

module.exports = { paginacao };
