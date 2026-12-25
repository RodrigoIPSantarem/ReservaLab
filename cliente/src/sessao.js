// Guarda o token do login num ficheiro, para não ser preciso entrar em cada comando.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

// Fica na pasta pessoal do utilizador, e não na do projeto, para nunca ir parar ao Git.
const FICHEIRO = path.join(os.homedir(), ".reservalab.json");

function guardarToken(token) {
  // 0o600 = só o dono pode ler e escrever. No Windows a proteção é a da pasta pessoal.
  fs.writeFileSync(FICHEIRO, JSON.stringify({ token }), { mode: 0o600 });
}

function lerToken() {
  try {
    return JSON.parse(fs.readFileSync(FICHEIRO, "utf8")).token;
  } catch {
    // Se o ficheiro não existir, é porque ainda não houve login.
    return null;
  }
}

function apagarToken() {
  fs.rmSync(FICHEIRO, { force: true }); // force: não dá erro se já não existir
}

module.exports = { guardarToken, lerToken, apagarToken };
