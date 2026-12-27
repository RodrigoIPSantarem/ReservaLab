// Regras do que aceitamos nos pedidos de reservas.
// Aqui só se vê o formato. As regras que precisam da base de dados estão no serviço.
const { z } = require("zod");
const { DIA } = require("../utils/datas");
const { paginacao, ID_MAXIMO } = require("./comum");

// Uma data em ISO 8601 com fuso, como "2026-12-28T10:00:00Z", transformada em Date.
// Sem fuso não sabíamos se 10:00 era a hora de Lisboa ou a UTC.
function data(campo) {
  return z.iso
    .datetime({ offset: true, error: `${campo} tem de ser uma data com fuso, como 2026-12-28T10:00:00Z.` })
    .transform((texto) => new Date(texto));
}

const criarReservaSchema = z.object({
  recursoId: z
    .int("O recurso é obrigatório.")
    .positive("O recurso não é válido.")
    .max(ID_MAXIMO, "O recurso não é válido."),
  inicio: data("O início"),
  fim: data("O fim"),
  // Opcional porque só faz sentido nas salas. O serviço exige-o quando é uma sala.
  numPessoas: z
    .int("O número de pessoas tem de ser um número inteiro.")
    .positive("O número de pessoas tem de ser pelo menos 1.")
    .optional(),
  finalidade: z
    .string("A finalidade é obrigatória.")
    .trim()
    .min(3, "A finalidade tem de ter pelo menos 3 caracteres.")
    .max(200, "A finalidade pode ter no máximo 200 caracteres."),
});

// Filtros da lista, que vêm no endereço (?estado=PENDENTE&pagina=2).
const listarReservasSchema = z.object({
  estado: z.enum(["PENDENTE", "APROVADA", "REJEITADA", "CANCELADA"], "O estado não é válido.").optional(),
  recursoId: z.coerce
    .number()
    .int("O recurso não é válido.")
    .positive("O recurso não é válido.")
    .max(ID_MAXIMO, "O recurso não é válido.")
    .optional(),
  ...paginacao,
});

// Ao rejeitar, o motivo é obrigatório, para a pessoa saber porquê (R8).
const rejeitarReservaSchema = z.object({
  motivo: z
    .string("O motivo é obrigatório.")
    .trim()
    .min(5, "O motivo tem de ter pelo menos 5 caracteres.")
    .max(300, "O motivo pode ter no máximo 300 caracteres."),
});

// Período da grelha. O máximo de 14 dias evita que alguém peça anos de reservas de uma vez.
const ocupacaoSchema = z
  .object({ de: data("O parâmetro de"), ate: data("O parâmetro ate") })
  .refine(({ de, ate }) => ate > de && ate - de <= 14 * DIA, {
    path: ["ate"],
    error: "O período tem de acabar depois de começar e ter no máximo 14 dias.",
  });

module.exports = { criarReservaSchema, listarReservasSchema, rejeitarReservaSchema, ocupacaoSchema };
