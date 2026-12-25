// Regras do que aceitamos nos pedidos de reservas.
// Aqui só se vê o formato. As regras que precisam da base de dados estão no serviço.
const { z } = require("zod");
const { DIA } = require("../utils/datas");

// Uma data em ISO 8601 com fuso, como "2026-12-28T10:00:00Z", transformada em Date.
// Sem fuso não sabíamos se 10:00 era a hora de Lisboa ou a UTC.
function data(campo) {
  return z.iso
    .datetime({ offset: true, error: `${campo} tem de ser uma data com fuso, como 2026-12-28T10:00:00Z.` })
    .transform((texto) => new Date(texto));
}

const criarReservaSchema = z.object({
  recursoId: z.int("O recurso é obrigatório.").positive("O recurso não é válido."),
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

// O que vem no endereço (?estado=PENDENTE&pagina=2) chega sempre como texto.
// O "coerce" converte esse texto para número antes de verificar.
const listarReservasSchema = z.object({
  estado: z.enum(["PENDENTE", "APROVADA", "REJEITADA", "CANCELADA"], "O estado não é válido.").optional(),
  recursoId: z.coerce.number().int("O recurso não é válido.").positive("O recurso não é válido.").optional(),
  pagina: z.coerce.number().int("A página não é válida.").min(1, "A página começa em 1.").default(1),
  limite: z.coerce
    .number()
    .int("O limite não é válido.")
    .min(1, "O limite é entre 1 e 50.")
    .max(50, "O limite é entre 1 e 50.")
    .default(20),
});

// Período da grelha. O máximo de 14 dias evita que alguém peça anos de reservas de uma vez.
const ocupacaoSchema = z
  .object({ de: data("O parâmetro de"), ate: data("O parâmetro ate") })
  .refine(({ de, ate }) => ate > de && ate - de <= 14 * DIA, {
    path: ["ate"],
    error: "O período tem de acabar depois de começar e ter no máximo 14 dias.",
  });

module.exports = { criarReservaSchema, listarReservasSchema, ocupacaoSchema };
