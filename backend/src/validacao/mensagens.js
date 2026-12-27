// Regras das mensagens que o servidor WebSocket aceita.
const { z } = require("zod");
const { ID_MAXIMO } = require("./comum");

const recursoId = z.int().positive().max(ID_MAXIMO);

// O campo "tipo" diz qual dos três formatos a mensagem tem de cumprir.
const mensagemSchema = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("autenticar"), token: z.string() }),
  z.object({ tipo: z.literal("subscrever"), recursoId }),
  z.object({ tipo: z.literal("anular_subscricao"), recursoId }),
]);

module.exports = { mensagemSchema };
