// Regras do que aceitamos nos pedidos de gestão de utilizadores.
const { z } = require("zod");
const { paginacao } = require("./comum");

const listarUtilizadoresSchema = z.object(paginacao);

const mudarPapelSchema = z.object({
  papel: z.enum(["ESTUDANTE", "DOCENTE", "ADMIN"], "O papel tem de ser ESTUDANTE, DOCENTE ou ADMIN."),
});

module.exports = { listarUtilizadoresSchema, mudarPapelSchema };
