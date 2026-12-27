// Regras do que aceitamos ao criar uma subscrição de webhooks.
const { z } = require("zod");
const { paginacao } = require("./comum");
const { EVENTOS } = require("../webhooks/envio");
const { webhookAnfitrioesPermitidos } = require("../config/ambiente");

// É a nossa API que vai fazer pedidos a este endereço, de dentro da rede da escola.
// Sem esta lista, dava para a usar para chegar a máquinas internas. Chama-se SSRF a esse ataque.
function enderecoPermitido(texto) {
  if (!URL.canParse(texto)) return false;
  const { protocol, hostname } = new URL(texto);
  return ["http:", "https:"].includes(protocol) && webhookAnfitrioesPermitidos.includes(hostname);
}

const listarWebhooksSchema = z.object(paginacao);

const criarWebhookSchema = z.object({
  url: z
    .string("O endereço é obrigatório.")
    .trim()
    .max(200, "O endereço pode ter no máximo 200 caracteres.")
    .refine(enderecoPermitido, "O endereço não é válido ou não está na lista de anfitriões permitidos."),
  eventos: z
    .array(z.enum(EVENTOS, "Este evento não existe."), "Os eventos têm de ser uma lista.")
    .min(1, "Escolha pelo menos um evento.")
    // Um Set não guarda repetidos.
    .transform((eventos) => [...new Set(eventos)]),
});

module.exports = { listarWebhooksSchema, criarWebhookSchema };
