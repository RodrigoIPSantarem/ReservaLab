// Regras das mensagens que o servidor WebSocket aceita.
const { z } = require("zod");

// 2147483647 é o maior inteiro que a coluna id aceita no PostgreSQL.
const recursoId = z.int().positive().max(2147483647);

// O campo "tipo" diz qual dos três formatos a mensagem tem de cumprir.
const mensagemSchema = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("autenticar"), token: z.string() }),
  z.object({ tipo: z.literal("subscrever"), recursoId }),
  z.object({ tipo: z.literal("anular_subscricao"), recursoId }),
]);

module.exports = { mensagemSchema };
