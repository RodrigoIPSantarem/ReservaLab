// Escreve os resultados no terminal.
const { emLisboa } = require("./datas");

// Recebe uma lista de objetos e alinha-os em colunas. As chaves são os títulos.
function tabela(linhas) {
  if (linhas.length === 0) {
    console.log("Sem resultados.");
    return;
  }
  const colunas = Object.keys(linhas[0]);
  // A largura de cada coluna é a do seu texto mais comprido.
  const larguras = colunas.map((c) => Math.max(c.length, ...linhas.map((l) => String(l[c]).length)));
  const escrever = (valores) =>
    console.log(valores.map((v, i) => String(v).padEnd(larguras[i])).join("  ").trimEnd());

  escrever(colunas);
  escrever(larguras.map((n) => "-".repeat(n)));
  linhas.forEach((linha) => escrever(colunas.map((c) => linha[c])));
}

// Usada com a opção --json: escreve os dados em bruto, em vez da tabela.
// A tabela é para pessoas. O JSON é para outros programas, que o conseguem ler sem adivinhar
// onde começa cada coluna. Exemplo: reservalab minhas --json > reservas.json
function mostrarJson(dados) {
  // O "null, 2" só põe cada campo na sua linha, com 2 espaços, para também se conseguir ler.
  console.log(JSON.stringify(dados, null, 2));
}

// Prepara uma reserva para a tabela.
function linhaReserva(reserva) {
  const inicio = emLisboa(reserva.inicio);
  return {
    ID: reserva.id,
    RECURSO: reserva.recurso.nome,
    QUEM: reserva.utilizador.nome,
    DIA: inicio.dia,
    HORAS: `${inicio.hora}-${emLisboa(reserva.fim).hora}`,
    ESTADO: reserva.estado,
  };
}

module.exports = { tabela, mostrarJson, linhaReserva };
