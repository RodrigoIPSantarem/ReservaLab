#!/usr/bin/env node
// Ponto de entrada do cliente: lê o comando, chama a função certa e trata os erros.
const { parseArgs } = require("node:util");
const comandos = { ...require("./comandos"), ...require("./ouvir") };
const { ErroCliente, SAIDA } = require("./erros");

// O que aparece com --ajuda. Só os comandos desta lista podem ser executados.
const AJUDA = {
  login: "login --email ana@exemplo.pt",
  sair: "sair",
  recursos: "recursos [--tipo SALA|EQUIPAMENTO] [--pesquisa texto]",
  disponibilidade: "disponibilidade <recurso> [--dia 2026-12-28]",
  reservar:
    'reservar <recurso> --inicio 2026-12-28T14:00 --fim 2026-12-28T16:00 --finalidade "Estudo" [--pessoas 4]',
  minhas: "minhas",
  cancelar: "cancelar <reserva>",
  pendentes: "pendentes                          (ADMIN)",
  aprovar: "aprovar <reserva>                  (ADMIN)",
  rejeitar: 'rejeitar <reserva> --motivo "..."  (ADMIN)',
  ouvir: "ouvir <recurso>",
};

const OPCOES = {
  email: { type: "string" },
  tipo: { type: "string" },
  pesquisa: { type: "string" },
  dia: { type: "string" },
  inicio: { type: "string" },
  fim: { type: "string" },
  pessoas: { type: "string" },
  finalidade: { type: "string" },
  motivo: { type: "string" },
  json: { type: "boolean" }, // boolean: não leva valor, basta escrever --json
  ajuda: { type: "boolean" },
};

function mostrarAjuda() {
  console.log("Uso: reservalab <comando> [opções]\n");
  Object.values(AJUDA).forEach((exemplo) => console.log(`  ${exemplo}`));
  console.log("\nAs horas são sempre as de Lisboa. Com --json, a saída serve para outros programas.");
}

async function principal() {
  let argumentos;
  try {
    argumentos = parseArgs({ options: OPCOES, allowPositionals: true });
  } catch {
    // O parseArgs lança erro quando aparece uma opção que não está na lista.
    throw new ErroCliente("Opção desconhecida ou sem valor.", SAIDA.USO_ERRADO);
  }

  const { values: opcoes, positionals } = argumentos;
  const [nome, ...valores] = positionals;

  if (opcoes.ajuda) return mostrarAjuda();
  if (!Object.hasOwn(AJUDA, nome ?? "")) {
    mostrarAjuda();
    process.exitCode = SAIDA.USO_ERRADO;
    return;
  }

  try {
    await comandos[nome](valores, opcoes);
  } catch (erro) {
    // Quando o comando está mal escrito, mostra como se usa.
    if (erro.codigoSaida === SAIDA.USO_ERRADO) erro.message += `\nUso: reservalab ${AJUDA[nome]}`;
    throw erro;
  }
}

principal().catch((erro) => {
  // Um ErroCliente já traz a mensagem certa. Outro erro é uma falha do programa, e mostra-se todo.
  console.error(erro instanceof ErroCliente ? erro.message : erro);
  process.exitCode = erro.codigoSaida ?? 1;
});
