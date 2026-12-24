// Regras de datas das reservas (R1). São funções puras: não usam a base de dados
// nem o Express, por isso testam-se sozinhas.
const ErroApp = require("./ErroApp");

const MINUTO = 60 * 1000; // em milissegundos
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;

const ABERTURA = "08:00";
const FECHO = "23:00";

// Converte uma data para o dia e a hora de Lisboa.
// As datas chegam em UTC, mas a escola abre às 08:00 de Lisboa, que no verão são 07:00 UTC.
// O formato sueco ("sv-SE") é o que escreve "2026-12-28 10:30:00", fácil de cortar e comparar.
function emLisboa(data) {
  const texto = data.toLocaleString("sv-SE", { timeZone: "Europe/Lisbon" });
  return { dia: texto.slice(0, 10), hora: texto.slice(11, 16) };
}

// R1: lança erro 400 se o intervalo não puder ser reservado.
// O "agora" é um parâmetro para os testes poderem escolher que horas são.
function validarIntervalo(inicio, fim, agora = new Date()) {
  const duracao = fim - inicio; // subtrair datas dá milissegundos
  const comeco = emLisboa(inicio);
  const termo = emLisboa(fim);

  // Guarda todos os problemas, para o formulário os mostrar de uma vez.
  const detalhes = [];
  const problema = (campo, motivo) => detalhes.push({ campo, motivo });

  if (duracao <= 0) {
    problema("fim", "O fim tem de ser depois do início.");
  } else if (duracao < 30 * MINUTO || duracao > 4 * HORA) {
    problema("fim", "A reserva tem de durar entre 30 minutos e 4 horas.");
  }

  // O resto da divisão é zero quando a hora é certa ou meia hora (10:00, 10:30).
  if (inicio % (30 * MINUTO) !== 0) problema("inicio", "O início tem de ser à hora certa ou à meia hora.");
  if (fim % (30 * MINUTO) !== 0) problema("fim", "O fim tem de ser à hora certa ou à meia hora.");

  if (inicio <= agora) problema("inicio", "O início tem de ser no futuro.");
  if (inicio - agora > 30 * DIA) problema("inicio", "Só se pode reservar com 30 dias de antecedência.");

  // Comparar "08:00" com "10:30" como texto funciona porque têm sempre dois algarismos.
  if (comeco.hora < ABERTURA || termo.hora > FECHO || comeco.dia !== termo.dia) {
    problema("inicio", "As reservas são entre as 08:00 e as 23:00 do mesmo dia.");
  }

  if (detalhes.length > 0) {
    throw new ErroApp(400, "VALIDACAO", "O horário escolhido não é válido.", detalhes);
  }
}

module.exports = { validarIntervalo, HORA, DIA };
