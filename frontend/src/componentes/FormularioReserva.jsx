// Formulário de nova reserva, dentro de uma janela por cima da grelha.
import { useState } from "react";
import { HORAS, deLisboa, formatarDia } from "../utils/datas.js";
import { enviar, errosPorCampo } from "../servicos/pedidos.js";
import Botao from "./Botao.jsx";
import CampoSelecao from "./CampoSelecao.jsx";
import CampoTexto from "./CampoTexto.jsx";
import EstadoErro from "./EstadoErro.jsx";
import Modal from "./Modal.jsx";
import "../estilos/formulario.css";

const MAXIMO_BLOCOS = 8; // 4 horas, em blocos de 30 minutos (R1)

// O CampoSelecao quer uma lista de { id, nome }. Aqui são os dois a própria hora.
function paraOpcoes(horas) {
  return horas.map((hora) => ({ id: hora, nome: hora }));
}

// As horas a que pode acabar uma reserva que começa a esta hora.
function horasDeFim(inicio) {
  const posicao = HORAS.indexOf(inicio);
  return HORAS.slice(posicao + 1, posicao + 1 + MAXIMO_BLOCOS);
}

// Verifica antes de enviar, para dar resposta imediata. A API volta a verificar tudo.
function validar(recurso, numPessoas, finalidade) {
  const erros = {};
  const pessoas = Number(numPessoas);
  if (recurso.tipo === "SALA") {
    if (!Number.isInteger(pessoas) || pessoas < 1) {
      erros.numPessoas = "Escreva quantas pessoas vão, com um número inteiro.";
    } else if (pessoas > recurso.capacidade) {
      erros.numPessoas = `Esta sala leva no máximo ${recurso.capacidade} pessoas.`;
    }
  }
  if (finalidade.trim().length < 3) {
    erros.finalidade = "A finalidade tem de ter pelo menos 3 caracteres.";
  }
  return erros;
}

// Recebe o recurso, o dia e a hora do bloco clicado, e se o pedido vai precisar de aprovação.
// aoReservar é chamada com a reserva criada.
export default function FormularioReserva({
  recurso,
  dia,
  hora,
  precisaAprovacao,
  aoFechar,
  aoReservar,
}) {
  const [inicio, setInicio] = useState(hora);
  // Sugere uma hora de duração, ou meia se já não couber antes das 23:00.
  const [fim, setFim] = useState(horasDeFim(hora)[1] ?? horasDeFim(hora)[0]);
  const [numPessoas, setNumPessoas] = useState("");
  const [finalidade, setFinalidade] = useState("");
  const [erros, setErros] = useState({}); // um texto por campo
  const [erroGeral, setErroGeral] = useState("");
  const [aEnviar, setAEnviar] = useState(false);

  // Se o novo início deixar o fim impossível, escolhe o primeiro fim que dá.
  function mudarInicio(novo) {
    setInicio(novo);
    if (!horasDeFim(novo).includes(fim)) setFim(horasDeFim(novo)[0]);
  }

  async function aoSubmeter(evento) {
    evento.preventDefault();
    const encontrados = validar(recurso, numPessoas, finalidade);
    setErros(encontrados);
    setErroGeral("");
    if (Object.keys(encontrados).length > 0) return;

    setAEnviar(true); // trava o botão, para um duplo clique não enviar dois pedidos
    try {
      const reserva = await enviar("/reservas", {
        recursoId: recurso.id,
        inicio: deLisboa(dia, inicio), // o JSON escreve a data em UTC
        fim: deLisboa(dia, fim),
        // Num equipamento vai undefined, e o JSON deixa o campo de fora.
        numPessoas: recurso.tipo === "SALA" ? Number(numPessoas) : undefined,
        finalidade,
      });
      aoReservar(reserva);
    } catch (falha) {
      // Aqui chegam, por exemplo, o 409 (horário já ocupado) e o 422 (limite de reservas).
      setErros(errosPorCampo(falha));
      setErroGeral(falha.message);
      setAEnviar(false);
    }
  }

  return (
    <Modal aberto titulo={`Reservar ${recurso.nome}`} aoFechar={aoFechar}>
      <p>
        {formatarDia(dia, {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      </p>
      {/* O noValidate desliga os avisos do browser, para usarmos os nossos junto de cada campo. */}
      <form className="formulario" onSubmit={aoSubmeter} noValidate>
        <div className="lado-a-lado">
          <CampoSelecao
            id="inicio"
            etiqueta="Início"
            opcoes={paraOpcoes(HORAS.slice(0, -1))}
            valor={inicio}
            aoMudar={mudarInicio}
            erro={erros.inicio}
          />
          <CampoSelecao
            id="fim"
            etiqueta="Fim"
            opcoes={paraOpcoes(horasDeFim(inicio))}
            valor={fim}
            aoMudar={setFim}
            erro={erros.fim}
          />
        </div>
        {recurso.tipo === "SALA" && (
          <CampoTexto
            id="numPessoas"
            etiqueta={`Número de pessoas (máximo ${recurso.capacidade})`}
            tipo="number"
            valor={numPessoas}
            aoMudar={setNumPessoas}
            erro={erros.numPessoas}
          />
        )}
        <CampoTexto
          id="finalidade"
          etiqueta="Finalidade (por exemplo, estudo de grupo)"
          valor={finalidade}
          aoMudar={setFinalidade}
          erro={erros.finalidade}
        />
        {precisaAprovacao && (
          <p>
            O pedido fica pendente até o técnico decidir. O horário fica logo
            guardado para si.
          </p>
        )}
        {erroGeral && <EstadoErro erro={erroGeral} />}
        <Botao
          tipo="submit"
          texto={
            aEnviar
              ? "A enviar..."
              : precisaAprovacao
                ? "Pedir reserva"
                : "Reservar"
          }
          desativado={aEnviar}
        />
      </form>
    </Modal>
  );
}
