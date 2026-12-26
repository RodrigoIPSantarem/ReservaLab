// As reservas de quem tem sessão, separadas em próximas e passadas.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWebSocket } from "../hooks/useWebSocket.js";
import { Requisicao } from "../servicos/api.js";
import { enviar } from "../servicos/pedidos.js";
import Botao from "../componentes/Botao.jsx";
import Carregando from "../componentes/Carregando.jsx";
import EstadoErro from "../componentes/EstadoErro.jsx";
import EstadoVazio from "../componentes/EstadoVazio.jsx";
import ListaReservas from "../componentes/ListaReservas.jsx";
import Modal from "../componentes/Modal.jsx";
import Notificacao from "../componentes/Notificacao.jsx";

export default function AsMinhasReservas() {
  const navigate = useNavigate();
  const [agora, setAgora] = useState(() => new Date());
  const [lista, setLista] = useState(null); // a resposta da API: { dados, total, ... }
  const [erro, setErro] = useState("");
  const [separador, setSeparador] = useState("proximas");
  const [aCancelar, setACancelar] = useState(null); // a reserva à espera de confirmação
  const [erroCancelar, setErroCancelar] = useState("");
  const [aviso, setAviso] = useState("");
  // Somar 1 a este número volta a pedir a lista (o mesmo truque do Recurso.jsx).
  const [versao, setVersao] = useState(0);
  const recarregar = () => setVersao((anterior) => anterior + 1);

  useEffect(() => {
    // A API só devolve as reservas de quem pede, e no máximo 50 de cada vez.
    Requisicao("/reservas?limite=50")
      .then((resposta) => {
        setLista(resposta);
        setAgora(new Date());
        setErro("");
      })
      .catch((falha) => setErro(falha.message));
  }, [versao]);

  // Quando o técnico decide uma destas reservas, a lista mostra logo o estado novo.
  useWebSocket({
    aoReceber: ({ tipo }) => {
      if (tipo === "reserva.decidida") recarregar();
    },
  });

  async function confirmarCancelamento() {
    try {
      await enviar(`/reservas/${aCancelar.id}/cancelar`);
      fecharModal();
      setAviso("Reserva cancelada.");
      recarregar();
    } catch (falha) {
      setErroCancelar(falha.message);
    }
  }

  function fecharModal() {
    setACancelar(null);
    setErroCancelar("");
  }

  if (erro) return <EstadoErro erro={erro} aoTentarDeNovo={recarregar} />;
  if (!lista) return <Carregando />;

  // Uma reserva é passada quando já acabou. A API manda da mais recente para a mais antiga,
  // que é a ordem certa para as passadas. Nas próximas interessa a que vem primeiro.
  const proximas = lista.dados
    .filter(({ fim }) => new Date(fim) > agora)
    .reverse();
  const passadas = lista.dados.filter(({ fim }) => new Date(fim) <= agora);
  const visiveis = separador === "proximas" ? proximas : passadas;

  return (
    <>
      <title>As minhas reservas - ReservaLab</title>
      <h1>As minhas reservas</h1>
      <div className="separadores">
        {/* O separador aberto fica desativado: já lá estamos. */}
        <Botao
          texto={`Próximas (${proximas.length})`}
          acao={() => setSeparador("proximas")}
          desativado={separador === "proximas"}
        />
        <Botao
          texto={`Passadas (${passadas.length})`}
          acao={() => setSeparador("passadas")}
          desativado={separador === "passadas"}
        />
      </div>

      {visiveis.length > 0 ? (
        <ListaReservas
          reservas={visiveis}
          agora={agora}
          aoCancelar={setACancelar}
        />
      ) : (
        <EstadoVazio
          mensagem="Não há reservas aqui."
          textoAcao="Ver o catálogo"
          acao={() => navigate("/")}
        />
      )}
      {lista.total > lista.dados.length && (
        <p>A mostrar só as 50 reservas mais recentes.</p>
      )}
      <p>Pode cancelar até 1 hora antes do início.</p>

      <Modal
        aberto={aCancelar !== null}
        titulo="Cancelar reserva"
        aoFechar={fecharModal}
      >
        <p>
          Quer mesmo cancelar a reserva de {aCancelar?.recurso.nome}? O horário
          fica livre.
        </p>
        {erroCancelar && <EstadoErro erro={erroCancelar} />}
        <Botao texto="Sim, cancelar" acao={confirmarCancelamento} />
      </Modal>
      <Notificacao
        mensagem={aviso}
        tipo="sucesso"
        aoFechar={() => setAviso("")}
      />
    </>
  );
}
