// Um comando do cliente por função. Cada uma recebe:
//   valores: o que vem depois do nome do comando (ex.: o id)
//   opcoes:  o que vem com dois traços (ex.: --dia 2026-12-28)
// Os comandos que mostram dados aceitam --json: se vier, escrevem-nos em bruto e terminam ali,
// sem fazer a tabela.
const readline = require("node:readline/promises");
const { Writable } = require("node:stream");
const { pedir } = require("./api");
const { guardarToken, apagarToken } = require("./sessao");
const { emLisboa, deLisboa } = require("./datas");
const { tabela, mostrarJson, linhaReserva } = require("./mostrar");
const { ErroCliente, SAIDA } = require("./erros");

const erroDeUso = (mensagem) => new ErroCliente(mensagem, SAIDA.USO_ERRADO);

// Lê o id que vem a seguir ao comando e confirma que é um número.
function lerId(valores) {
  if (!/^\d+$/.test(valores[0] ?? "")) throw erroDeUso("Falta o id, que tem de ser um número.");
  return Number(valores[0]);
}

function exigir(opcoes, ...nomes) {
  const emFalta = nomes.filter((nome) => !opcoes[nome]);
  if (emFalta.length > 0) throw erroDeUso(`Falta: ${emFalta.map((n) => `--${n}`).join(", ")}`);
}

// Lê uma data e hora de Lisboa e devolve-a em UTC, como a API pede.
function lerDataHora(texto, opcao) {
  const data = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(texto) ? deLisboa(texto) : null;
  // O JavaScript aceita 30 de fevereiro e passa-o para março. Por isso converte-se a data
  // de volta para Lisboa e confirma-se que é a que a pessoa escreveu.
  const valida = data && !isNaN(data) && `${emLisboa(data).dia}T${emLisboa(data).hora}` === texto;
  if (!valida) {
    const exemplo = opcao === "dia" ? "2026-12-28" : "2026-12-28T10:30";
    throw erroDeUso(`--${opcao} tem de ser como ${exemplo}.`);
  }
  return data.toISOString();
}

// Pergunta a palavra-passe sem a mostrar. Não é uma opção (--password)
// porque ficaria escrita no histórico do terminal.
async function perguntarPassword() {
  process.stdout.write("Palavra-passe: ");
  // O readline repete no ecrã o que se escreve. Damos-lhe uma saída que deita tudo fora.
  const semEco = new Writable({ write: (texto, codificacao, pronto) => pronto() });
  const rl = readline.createInterface({ input: process.stdin, output: semEco, terminal: process.stdin.isTTY });
  const password = await rl.question("");
  rl.close();
  console.log();
  return password;
}

async function login(valores, opcoes) {
  exigir(opcoes, "email");
  const password = await perguntarPassword();
  const { token, utilizador } = await pedir("POST", "/auth/login", { email: opcoes.email, password });
  guardarToken(token);
  console.log(`Olá, ${utilizador.nome}. Sessão iniciada como ${utilizador.papel}.`);
}

async function sair() {
  apagarToken();
  console.log("Sessão terminada.");
}

async function recursos(valores, opcoes) {
  // O URLSearchParams trata dos espaços e acentos no endereço.
  const filtros = new URLSearchParams({ limite: 50 });
  if (opcoes.tipo) filtros.set("tipo", opcoes.tipo.toUpperCase());
  if (opcoes.pesquisa) filtros.set("pesquisa", opcoes.pesquisa);

  const resposta = await pedir("GET", `/recursos?${filtros}`);
  if (opcoes.json) return mostrarJson(resposta.dados);
  tabela(
    resposta.dados.map((r) => ({
      ID: r.id,
      NOME: r.nome,
      TIPO: r.tipo,
      LUGARES: r.capacidade ?? "-",
      APROVACAO: r.requerAprovacao ? "sim" : "não",
    }))
  );
}

// Mostra o dia dividido em livre e ocupado, das 08:00 às 23:00.
async function disponibilidade(valores, opcoes) {
  const id = lerId(valores);
  const dia = opcoes.dia ?? emLisboa(new Date()).dia; // sem --dia, é hoje
  const abertura = lerDataHora(`${dia}T08:00`, "dia");
  const fecho = lerDataHora(`${dia}T23:00`, "dia");

  const filtros = new URLSearchParams({ de: abertura, ate: fecho });
  const { dados: ocupados } = await pedir("GET", `/recursos/${id}/ocupacao?${filtros}`);

  // A API só diz o que está ocupado, por ordem. O que sobra entre cada um está livre.
  const periodos = [];
  let ate = abertura; // até onde já preenchemos o dia
  for (const { inicio, fim } of ocupados) {
    if (inicio > ate) periodos.push({ inicio: ate, fim: inicio, estado: "livre" });
    periodos.push({ inicio, fim, estado: "ocupado" });
    ate = fim;
  }
  if (ate < fecho) periodos.push({ inicio: ate, fim: fecho, estado: "livre" });

  if (opcoes.json) return mostrarJson(periodos);
  console.log(`Recurso ${id}, dia ${dia}`);
  tabela(periodos.map((p) => ({ HORAS: `${emLisboa(p.inicio).hora}-${emLisboa(p.fim).hora}`, ESTADO: p.estado })));
}

async function reservar(valores, opcoes) {
  const recursoId = lerId(valores);
  exigir(opcoes, "inicio", "fim", "finalidade");
  const reserva = await pedir("POST", "/reservas", {
    recursoId,
    inicio: lerDataHora(opcoes.inicio, "inicio"),
    fim: lerDataHora(opcoes.fim, "fim"),
    finalidade: opcoes.finalidade,
    // Só se envia quando vem. Nos equipamentos não é preciso.
    numPessoas: opcoes.pessoas && Number(opcoes.pessoas),
  });
  if (opcoes.json) return mostrarJson(reserva);
  console.log(
    reserva.estado === "PENDENTE" ? "Pedido enviado. Falta a aprovação do técnico." : "Reserva confirmada."
  );
  tabela([linhaReserva(reserva)]);
}

async function mostrarReservas(caminho, opcoes) {
  const { dados } = await pedir("GET", caminho);
  if (opcoes.json) return mostrarJson(dados);
  tabela(dados.map(linhaReserva));
}

const minhas = (valores, opcoes) => mostrarReservas("/reservas?limite=50", opcoes);
const pendentes = (valores, opcoes) => mostrarReservas("/reservas?limite=50&estado=PENDENTE", opcoes);

// Cancelar, aprovar e rejeitar são iguais: uma ação sobre uma reserva.
async function agir(valores, acao, corpo) {
  const reserva = await pedir("POST", `/reservas/${lerId(valores)}/${acao}`, corpo);
  console.log(`A reserva ${reserva.id} ficou ${reserva.estado}.`);
}

const cancelar = (valores) => agir(valores, "cancelar");
const aprovar = (valores) => agir(valores, "aprovar");
async function rejeitar(valores, opcoes) {
  exigir(opcoes, "motivo");
  await agir(valores, "rejeitar", { motivo: opcoes.motivo });
}

module.exports = {
  login,
  sair,
  recursos,
  disponibilidade,
  reservar,
  minhas,
  cancelar,
  pendentes,
  aprovar,
  rejeitar,
  lerId,
};
