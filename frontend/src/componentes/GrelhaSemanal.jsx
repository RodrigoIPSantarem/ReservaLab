// A grelha: uma coluna por dia e uma linha por cada meia hora, das 08:00 às 23:00.
// Só desenha. Quem pede os dados à API é a página Recurso.jsx.
import { useState } from "react";
import {
  HORAS,
  deLisboa,
  emLisboa,
  formatarDia,
  somarDias,
} from "../utils/datas.js";
import "../estilos/grelha.css";

const TRINTA_DIAS = 30 * 24 * 60 * 60 * 1000; // em milissegundos
const TEXTOS = {
  ocupado: "Ocupado",
  aprovada: "Aprovada",
  pendente: "Pendente",
};

// Recebe:
//   segunda     primeiro dia da semana, como "2027-01-11"
//   ocupados    os horários ocupados, que qualquer pessoa pode ver: [{ inicio, fim }]
//   minhas      as reservas de quem tem sessão, para as pintar de outra cor
//   agora       a data atual, para fechar o que já passou
//   bloqueada   verdadeiro quando não se pode reservar (técnico ou recurso desativado)
//   aoEscolher  função chamada com (dia, hora) ao clicar num bloco livre
export default function GrelhaSemanal({
  segunda,
  ocupados,
  minhas,
  agora,
  bloqueada,
  aoEscolher,
}) {
  const dias = [0, 1, 2, 3, 4, 5, 6].map((quantos) =>
    somarDias(segunda, quantos),
  );
  const hoje = emLisboa(agora).dia;

  // No telemóvel só cabe um dia. Começa em hoje, ou na segunda se for outra semana.
  const [diaVisivel, setDiaVisivel] = useState(
    dias.includes(hoje) ? hoje : segunda,
  );

  // Junta a cada horário ocupado o dia, a posição na grelha e de quem é.
  const reservas = ocupados.map(({ inicio, fim }) => {
    // No mesmo recurso não há duas reservas à mesma hora, por isso basta comparar o início.
    const minha = minhas.find((reserva) => reserva.inicio === inicio);
    const comeco = emLisboa(inicio);
    const termo = emLisboa(fim);
    return {
      dia: comeco.dia,
      horario: `${comeco.hora}–${termo.hora}`,
      primeira: HORAS.indexOf(comeco.hora),
      ultima: HORAS.indexOf(termo.hora), // esta linha já fica livre
      tipo: minha ? minha.estado.toLowerCase() : "ocupado",
    };
  });

  // Desenha uma meia hora que não tem reserva: botão se der para reservar, senão um risco.
  function desenharLivre(dia, hora, linha) {
    const inicio = deLisboa(dia, hora);
    const fechado =
      bloqueada || inicio <= agora || inicio - agora > TRINTA_DIAS;
    const posicao = { gridRow: linha + 1 }; // no CSS as linhas começam em 1

    if (fechado)
      return <div key={hora} className="bloco-fechado" style={posicao} />;
    return (
      <button
        key={hora}
        type="button"
        className="bloco-livre"
        style={posicao}
        onClick={() => aoEscolher(dia, hora)}
        // Quem usa um leitor de ecrã ouve isto em vez de um botão sem nome.
        aria-label={`Reservar ${formatarDia(dia, { weekday: "long", day: "numeric" })} às ${hora}`}
      >
        {hora}
      </button>
    );
  }

  function desenharDia(dia) {
    const doDia = reservas.filter((reserva) => reserva.dia === dia);
    // As horas em que uma reserva pode começar são todas menos a última (23:00).
    const livres = HORAS.slice(0, -1).filter((_, linha) => {
      return !doDia.some(
        ({ primeira, ultima }) => linha >= primeira && linha < ultima,
      );
    });

    return (
      <div
        key={dia}
        className={dia === diaVisivel ? "coluna coluna-visivel" : "coluna"}
      >
        {livres.map((hora) => desenharLivre(dia, hora, HORAS.indexOf(hora)))}
        {doDia.map(({ horario, primeira, ultima, tipo }) => (
          // O gridRow "3 / 7" estica o bloco da linha 3 até ao início da linha 7.
          <div
            key={horario}
            className={`bloco-reserva bloco-${tipo}`}
            style={{ gridRow: `${primeira + 1} / ${ultima + 1}` }}
          >
            <strong>{TEXTOS[tipo]}</strong>
            <span>{horario}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grelha">
      <div className="grelha-dias">
        {dias.map((dia) => (
          // No computador é só o título da coluna. No telemóvel escolhe o dia a mostrar.
          <button
            key={dia}
            type="button"
            className={dia === hoje ? "dia dia-hoje" : "dia"}
            aria-pressed={dia === diaVisivel}
            onClick={() => setDiaVisivel(dia)}
          >
            {formatarDia(dia, { weekday: "short" }).slice(0, 3)}{" "}
            <strong>{formatarDia(dia, { day: "numeric" })}</strong>
          </button>
        ))}
      </div>
      <div className="grelha-corpo">
        <div className="coluna-horas">
          {/* Só mostra as horas certas, para não encher. */}
          {HORAS.slice(0, -1).map((hora) => (
            <span key={hora}>{hora.endsWith("00") && hora}</span>
          ))}
        </div>
        {dias.map(desenharDia)}
      </div>
    </div>
  );
}
