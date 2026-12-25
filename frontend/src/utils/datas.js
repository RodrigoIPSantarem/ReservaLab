// Datas e horas da interface.
// A API usa UTC. As pessoas pensam na hora de Lisboa, mesmo que o computador esteja noutro fuso.
// Aqui um dia é um texto como "2027-01-14" e uma hora é um texto como "14:30".

// Todas as horas da grelha, de meia em meia hora: "08:00", "08:30", ... até "23:00".
// São 31. A última só serve para acabar uma reserva, nunca para a começar.
export const HORAS = Array.from({ length: 31 }, (_, posicao) => {
  const minutos = 8 * 60 + posicao * 30;
  const hora = String(Math.floor(minutos / 60)).padStart(2, "0");
  return `${hora}:${minutos % 60 === 0 ? "00" : "30"}`;
});

// Diz que dia e que hora são em Lisboa numa certa data.
// O formato sueco ("sv-SE") é o que escreve "2026-12-28 10:30:00", fácil de cortar.
export function emLisboa(data) {
  const texto = new Date(data).toLocaleString("sv-SE", {
    timeZone: "Europe/Lisbon",
  });
  return { dia: texto.slice(0, 10), hora: texto.slice(11, 16) };
}

// O contrário: transforma um dia e uma hora de Lisboa numa data.
export function deLisboa(dia, hora) {
  // Começa por fingir que a hora já está em UTC...
  const palpite = new Date(`${dia}T${hora}Z`);
  // ...vê que horas seriam em Lisboa nesse momento...
  const lisboa = emLisboa(palpite);
  // ...e desconta a diferença: zero no inverno, uma hora no verão.
  const diferenca = new Date(`${lisboa.dia}T${lisboa.hora}Z`) - palpite;
  return new Date(palpite - diferenca);
}

// Transforma "2027-01-14" numa data. Usa o meio-dia para a mudança de hora nunca trocar o dia.
function paraData(dia) {
  return new Date(`${dia}T12:00Z`);
}

// somarDias("2027-01-31", 1) devolve "2027-02-01".
export function somarDias(dia, quantos) {
  const data = paraData(dia);
  data.setUTCDate(data.getUTCDate() + quantos);
  return data.toISOString().slice(0, 10);
}

// Devolve a segunda-feira da semana deste dia.
export function segundaFeira(dia) {
  // O getUTCDay dá 0 ao domingo. Com esta conta, a segunda fica 0 e o domingo 6.
  const diasDesdeSegunda = (paraData(dia).getUTCDay() + 6) % 7;
  return somarDias(dia, -diasDesdeSegunda);
}

// Escreve um dia por extenso, em português. As opções dizem que partes mostrar.
export function formatarDia(dia, opcoes) {
  return paraData(dia).toLocaleDateString("pt-PT", {
    timeZone: "UTC",
    ...opcoes,
  });
}
