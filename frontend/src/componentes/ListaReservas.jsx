// Lista de reservas em cartões, com o botão de cancelar nas que ainda dá para cancelar.
import { Link } from "react-router-dom";
import { emLisboa, formatarDia } from "../utils/datas.js";
import Botao from "./Botao.jsx";
import Cartao from "./Cartao.jsx";
import EtiquetaEstado from "./EtiquetaEstado.jsx";
import "../estilos/reservas.css";

const UMA_HORA = 60 * 60 * 1000; // em milissegundos

// R7: só se cancela uma reserva ativa e até 1 hora antes. A API volta a verificar.
function podeCancelar(reserva, agora) {
  const ativa = ["APROVADA", "PENDENTE"].includes(reserva.estado);
  return ativa && new Date(reserva.inicio) - agora > UMA_HORA;
}

export default function ListaReservas({ reservas, agora, aoCancelar }) {
  return (
    <ul className="lista-reservas">
      {reservas.map((reserva) => {
        const inicio = emLisboa(reserva.inicio);
        const fim = emLisboa(reserva.fim);
        return (
          <li key={reserva.id}>
            <Cartao>
              <div className="reserva">
                <div className="reserva-dados">
                  <Link to={`/recursos/${reserva.recurso.id}`}>
                    {reserva.recurso.nome}
                  </Link>
                  <span>
                    {formatarDia(inicio.dia, {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}
                    , {inicio.hora} às {fim.hora}
                  </span>
                  <span>{reserva.finalidade}</span>
                  {reserva.motivoRejeicao && (
                    <span>Motivo: {reserva.motivoRejeicao}</span>
                  )}
                </div>
                <EtiquetaEstado estado={reserva.estado} />
                {podeCancelar(reserva, agora) && (
                  <Botao texto="Cancelar" acao={() => aoCancelar(reserva)} />
                )}
              </div>
            </Cartao>
          </li>
        );
      })}
    </ul>
  );
}
