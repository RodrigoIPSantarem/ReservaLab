// Regras do registo, do login e da sessão.
// Este ficheiro não conhece o Express: recebe dados e devolve dados, ou lança um ErroApp.
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const prisma = require("../db/prisma");
const { jwtSegredo, jwtValidade } = require("../config/ambiente");
const { paraUtilizadorPublico } = require("../dto/utilizador");
const ErroApp = require("../utils/ErroApp");

// Quanto maior o custo, mais lento é calcular o hash, e mais difícil é adivinhá-lo.
const CUSTO_BCRYPT = 12;

// Hash de uma palavra-passe inventada. Vê em iniciarSessao para que serve.
const hashFicticio = bcrypt.hashSync("palavra-passe-inventada", CUSTO_BCRYPT);

// Cria uma conta nova. Os dados já vêm validados pelo Zod.
async function registar({ nome, email, password }) {
  // Guardamos só o hash. Nem nós conseguimos saber a palavra-passe original.
  const passwordHash = await bcrypt.hash(password, CUSTO_BCRYPT);

  try {
    const utilizador = await prisma.utilizador.create({
      // O papel é sempre ESTUDANTE. Só um ADMIN o pode mudar depois.
      data: { nome, email, passwordHash, papel: "ESTUDANTE" },
    });
    return paraUtilizadorPublico(utilizador);
  } catch (erro) {
    // P2002 é o código do Prisma para "este valor único já existe".
    // Deixamos a base de dados decidir, porque com dois registos ao mesmo tempo
    // uma pergunta prévia ("este email existe?") podia responder "não" aos dois.
    if (erro.code === "P2002") {
      throw new ErroApp(409, "CONFLITO", "Já existe uma conta com este email.");
    }
    // Outro erro qualquer segue o seu caminho e dá 500.
    throw erro;
  }
}

// Verifica o email e a palavra-passe e devolve um token.
async function iniciarSessao({ email, password }) {
  const utilizador = await prisma.utilizador.findUnique({ where: { email } });

  // Se o email não existir, comparamos na mesma com o hash inventado.
  // Assim a resposta demora o mesmo, e ninguém descobre que contas existem pelo tempo.
  const hash = utilizador ? utilizador.passwordHash : hashFicticio;
  const passwordCerta = await bcrypt.compare(password, hash);

  if (!utilizador || !passwordCerta || !utilizador.ativo) {
    // Fica registado no servidor, sem a palavra-passe.
    console.warn(`Login falhado: ${email}`);
    // A mensagem é igual nos três casos, para não dizer qual deles falhou.
    throw new ErroApp(401, "NAO_AUTENTICADO", "Email ou palavra-passe incorretos.");
  }

  // O token leva só o id do utilizador ("sub"). O papel não vai lá dentro:
  // é lido da base de dados em cada pedido.
  const token = jwt.sign({ sub: String(utilizador.id) }, jwtSegredo, {
    algorithm: "HS256",
    expiresIn: jwtValidade,
  });

  return { token, utilizador: paraUtilizadorPublico(utilizador) };
}

// Vai buscar o dono de um token. Recusa se a conta já não existir ou estiver desativada.
async function obterUtilizadorAtivo(id) {
  const utilizador = await prisma.utilizador.findUnique({ where: { id } });

  if (!utilizador || !utilizador.ativo) {
    throw new ErroApp(401, "NAO_AUTENTICADO", "É necessário iniciar sessão.");
  }
  return paraUtilizadorPublico(utilizador);
}

// Diz de quem é um token. Usada pela API REST e pelos WebSockets.
async function utilizadorDoToken(token) {
  let conteudo;
  try {
    // Confirma a assinatura e a validade. Só aceitamos HS256, para ninguém
    // nos enviar um token que diga usar outro algoritmo, ou nenhum.
    conteudo = jwt.verify(token, jwtSegredo, { algorithms: ["HS256"] });
  } catch {
    throw new ErroApp(401, "NAO_AUTENTICADO", "Token inválido ou expirado.");
  }

  // Fica fora do try de propósito: se a base de dados falhar, a resposta
  // tem de ser 500 e não "token inválido".
  return obterUtilizadorAtivo(Number(conteudo.sub));
}

module.exports = { registar, iniciarSessao, utilizadorDoToken };
