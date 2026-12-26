// Avisa o dono quando o técnico aprova ou rejeita uma reserva, esteja em que página estiver.
import { useState } from "react";
import { useWebSocket } from "../hooks/useWebSocket.js";
import { Requisicao } from "../servicos/api.js";
import Notificacao from "./Notificacao.jsx";
import "../estilos/avisodecisao.css";

export default function AvisoDecisao() {
  const [aviso, setAviso] = useState(null); // { texto, tipo }

  async function aoReceber({ tipo, reservaId, estado, motivoRejeicao }) {
    if (tipo !== "reserva.decidida") return;
    const aprovada = estado === "APROVADA";

    let nome = "";
    try {
      // O aviso só traz o número da reserva. O nome da sala pede-se à API.
      const reserva = await Requisicao(`/reservas/${reservaId}`);
      nome = ` de ${reserva.recurso.nome}`;
    } catch {
      // Sem o nome, o aviso continua a ser útil.
    }

    setAviso({
      texto: aprovada
        ? `A sua reserva${nome} foi aprovada.`
        : `A sua reserva${nome} foi rejeitada. Motivo: ${motivoRejeicao}`,
      tipo: aprovada ? "sucesso" : "erro",
    });
  }

  useWebSocket({ aoReceber });

  return (
    <div className="aviso-decisao">
      <Notificacao
        mensagem={aviso?.texto}
        tipo={aviso?.tipo}
        aoFechar={() => setAviso(null)}
      />
    </div>
  );
}
