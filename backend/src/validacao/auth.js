// Regras do que aceitamos no registo e no login.
// O Zod verifica os dados antes de chegarem ao serviço e à base de dados.
const { z } = require("zod");

// Usado no registo e no login. O trim tira espaços e o toLowerCase
// faz com que "Ana@x.pt" e "ana@x.pt" sejam a mesma conta.
const email = z
  .string("O email é obrigatório.")
  .trim()
  .toLowerCase()
  .email("O email não é válido.");

// O bcrypt só lê os primeiros 72 bytes. Se aceitássemos mais, duas palavras-passe
// longas com o mesmo início seriam consideradas iguais.
function cabeNoBcrypt(texto) {
  return Buffer.byteLength(texto) <= 72;
}

// Se o pedido trouxer campos a mais, como "papel", o Zod deita-os fora.
// É por isso que ninguém se consegue registar como ADMIN.
const registoSchema = z.object({
  nome: z
    .string("O nome é obrigatório.")
    .trim()
    .min(2, "O nome tem de ter pelo menos 2 caracteres.")
    .max(80, "O nome pode ter no máximo 80 caracteres."),
  email,
  password: z
    .string("A palavra-passe é obrigatória.")
    .min(10, "A palavra-passe tem de ter pelo menos 10 caracteres.")
    .refine(cabeNoBcrypt, "A palavra-passe é demasiado longa."),
});

// No login não repetimos o mínimo de 10 caracteres:
// uma palavra-passe curta é só uma tentativa errada.
const loginSchema = z.object({
  email,
  password: z
    .string("A palavra-passe é obrigatória.")
    .refine(cabeNoBcrypt, "A palavra-passe é demasiado longa."),
});

module.exports = { registoSchema, loginSchema };
