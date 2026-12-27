const { z } = require("zod");

const descricao = z
  .string("A descrição tem de ser um texto.")
  .trim()
  .max(500, "A descrição pode ter no máximo 500 caracteres.")
  .nullable()
  .optional();

const localizacao = z
  .string("A localização tem de ser um texto.")
  .trim()
  .nullable()
  .optional();

const capacidade = z
  .int("A capacidade tem de ser um número inteiro.")
  .min(1, "A capacidade tem de ser pelo menos 1.")
  .max(200, "A capacidade pode ser no máximo 200.")
  .nullable()
  .optional();

const requerAprovacao = z
  .boolean("requerAprovacao tem de ser um valor booleano.")
  .optional();

const ativo = z
  .boolean("O valor ativo tem de ser um valor booleano.")
  .optional();

const listarSchema = z.object({
  tipo: z
    .enum(["SALA", "EQUIPAMENTO"], "O tipo tem de ser SALA ou EQUIPAMENTO.")
    .optional(),
  pesquisa: z
    .string()
    .trim()
    .optional(),
  pagina: z
    .coerce
    .number()
    .int()
    .min(1, "No mínimo só há uma página")
    .optional(),
  limite: z
    .coerce
    .number()
    .int()
    .min(1, "O limite mínimo é 1.")
    .max(50, "O limite máximo é 50.")
    .optional(),
});


const criarSchema = z.object({
  nome: z
    .string("O nome é obrigatório.")
    .trim()
    .min(3, "O nome tem de ter pelo menos 3 caracteres.")
    .max(100, "O nome pode ter no máximo 100 caracteres."),
  tipo: z.enum(["SALA", "EQUIPAMENTO"], "O tipo tem de ser SALA ou EQUIPAMENTO."),
  descricao,
  localizacao,
  capacidade,
  requerAprovacao,
  ativo,
});

//Para evitar conflitos, não se altera o tipo.
const alterarSchema = z.object({
  nome: z
    .string("O nome tem de ser um texto.")
    .trim()
    .min(3, "O nome tem de ter pelo menos 3 caracteres.")
    .max(100, "O nome pode ter no máximo 100 caracteres.")
    .optional(),
  descricao,
  localizacao,
  capacidade,
  requerAprovacao,
  ativo,
});

module.exports = { listarSchema, criarSchema, alterarSchema };
