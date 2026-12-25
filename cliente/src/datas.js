// Conversão entre a hora de Lisboa, que a pessoa escreve e lê, e a UTC, que a API usa.

// Mostra uma data na hora de Lisboa.
// O formato sueco ("sv-SE") é o que escreve "2026-12-28 10:30:00", fácil de cortar.
function emLisboa(data) {
  const texto = new Date(data).toLocaleString("sv-SE", { timeZone: "Europe/Lisbon" });
  return { dia: texto.slice(0, 10), hora: texto.slice(11, 16) };
}

// Transforma "2026-12-28T10:30", em hora de Lisboa, numa data.
function deLisboa(texto) {
  // Começa por fingir que o texto já está em UTC...
  const palpite = new Date(`${texto}Z`);
  // ...vê que horas seriam em Lisboa nesse momento...
  const { dia, hora } = emLisboa(palpite);
  // ...e desconta a diferença: zero no inverno, uma hora no verão.
  const diferenca = new Date(`${dia}T${hora}Z`) - palpite;
  return new Date(palpite - diferenca);
}

module.exports = { emLisboa, deLisboa };
