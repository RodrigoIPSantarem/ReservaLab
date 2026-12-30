// Página de um recurso: os dados dele e a grelha da semana, onde se reserva.
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useSessao } from "../contexto/SessaoContexto.js";
import { useWebSocket } from "../hooks/useWebSocket.js";
import { Requisicao } from "../servicos/api.js";
import { deLisboa, emLisboa, segundaFeira, somarDias } from "../utils/datas.js";
import Botao from "../componentes/Botao.jsx";
import Carregando from "../componentes/Carregando.jsx";
import EstadoErro from "../componentes/EstadoErro.jsx";
import FormularioReserva from "../componentes/FormularioReserva.jsx";
import GrelhaSemanal from "../componentes/GrelhaSemanal.jsx";
import Notificacao from "../componentes/Notificacao.jsx";

// Escreve "11 – 17 de janeiro de 2027", e trata sozinho das semanas que apanham dois meses.
const formatoSemana = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Lisbon",
});

export default function Recurso() {
  const { id } = useParams(); // o número que vem no endereço
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { utilizador, aCarregar } = useSessao();

  const [agora, setAgora] = useState(() => new Date());
  const [segunda, setSegunda] = useState(() =>
    segundaFeira(emLisboa(new Date()).dia),
  );
  const [recurso, setRecurso] = useState(null);
  const [ocupacao, setOcupacao] = useState(null); // { ocupados, minhas }
  const [erro, setErro] = useState("");
  const [escolha, setEscolha] = useState(null); // o bloco clicado: { dia, hora }
  const [aviso, setAviso] = useState("");
  // Somar 1 a este número faz o useEffect correr outra vez, ou seja, volta a pedir os dados.
  const [versao, setVersao] = useState(0);
  const recarregar = () => setVersao((anterior) => anterior + 1);

  const podeTerReservas = Boolean(utilizador) && utilizador.papel !== "ADMIN";

  // Pede os dados quando a página abre, quando muda a semana e quando se recarrega.
  useEffect(() => {
    // Sem isto pedia tudo duas vezes: antes e depois de saber quem tem sessão.
    if (aCarregar) return;
    let abandonado = false;

    async function carregar() {
      const periodo = new URLSearchParams({
        de: deLisboa(segunda, "00:00").toISOString(),
        ate: deLisboa(somarDias(segunda, 7), "00:00").toISOString(),
      });
      try {
        // Os três pedidos vão ao mesmo tempo, em vez de um à espera do outro.
        const [dadosRecurso, ocupados, minhas] = await Promise.all([
          Requisicao(`/recursos/${id}`),
          Requisicao(`/recursos/${id}/ocupacao?${periodo}`),
          podeTerReservas
            ? Requisicao(`/reservas?recursoId=${id}&limite=50`)
            : { dados: [] },
        ]);
        // Se entretanto a pessoa mudou de semana, esta resposta já não interessa.
        if (abandonado) return;
        setRecurso(dadosRecurso);
        setOcupacao({
          ocupados: ocupados.dados,
          // As canceladas e as rejeitadas já não ocupam o horário.
          minhas: minhas.dados.filter(({ estado }) =>
            ["APROVADA", "PENDENTE"].includes(estado),
          ),
        });
        setAgora(new Date());
        setErro("");
      } catch (falha) {
        if (!abandonado) setErro(falha.message);
      }
    }

    carregar();
    // O React chama esta função antes de voltar a correr o efeito, ou ao sair da página.
    return () => {
      abandonado = true;
    };
  }, [id, segunda, podeTerReservas, aCarregar, versao]);

  // Grelha ao vivo: quando a API avisa de uma mudança, volta a pedir os dados.
  // "religado" chega quando a ligação volta. Também recarrega, porque enquanto
  // esteve em baixo podem ter-se perdido avisos.
  const emDireto = useWebSocket({
    recursoId: Number(id),
    aoReceber: ({ tipo }) => {
      if (
        ["religado", "ocupacao.atualizada", "reserva.decidida"].includes(tipo)
      )
        recarregar();
    },
  });

  function mudarSemana(dias) {
    setSegunda(somarDias(segunda, dias));
    // Limpa a grelha. Senão, a semana nova parecia toda livre até a resposta chegar.
    setOcupacao(null);
    setErro("");
  }

  function aoEscolher(dia, hora) {
    // Quem não tem sessão vai entrar primeiro e depois volta a esta página.
    if (!utilizador) return navigate("/entrar", { state: { de: pathname } });
    setEscolha({ dia, hora });
  }

  function aoReservar(reserva) {
    setEscolha(null);
    setAviso(
      reserva.estado === "PENDENTE"
        ? "Pedido enviado. Fica pendente até o técnico decidir."
        : "Reserva aprovada.",
    );
    recarregar();
  }

  function fecharFormulario() {
    setEscolha(null);
    // Se falhou porque alguém ocupou o horário, a grelha tem de o mostrar.
    recarregar();
  }

  // Se já há dados no ecrã, uma falha a atualizar não os apaga, nem ao formulário aberto.
  if (erro && !recurso) return <EstadoErro erro={erro} aoTentarDeNovo={recarregar} />;
  if (!recurso) return <Carregando />;

  const domingo = somarDias(segunda, 6);
  const semanaAtual = segundaFeira(emLisboa(agora).dia);
  // Não vale a pena mostrar semanas em que já não se pode reservar (30 dias, R1).
  const ultimaSemana = segundaFeira(somarDias(emLisboa(agora).dia, 30));
  // Junta só o que existir: um equipamento não tem capacidade.
  const descricao = [
    recurso.localizacao,
    recurso.capacidade && `Até ${recurso.capacidade} pessoas`,
    recurso.descricao,
  ].filter(Boolean);

  return (
    <>
      <title>{`${recurso.nome} - ReservaLab`}</title>
      <Link to="/">Voltar ao catálogo</Link>
      <h1>{recurso.nome}</h1>
      <p>{descricao.join(" · ")}</p>
      {!recurso.ativo && (
        <p>Este recurso está desativado e não aceita reservas novas.</p>
      )}
      {recurso.requerAprovacao && (
        <p>Os pedidos de estudantes precisam de aprovação.</p>
      )}

      <div className="grelha-topo">
        <Botao
          texto="Semana anterior"
          acao={() => mudarSemana(-7)}
          desativado={segunda <= semanaAtual}
        />
        <Botao
          texto="Semana seguinte"
          acao={() => mudarSemana(7)}
          desativado={segunda >= ultimaSemana}
        />
        <strong>
          {formatoSemana.formatRange(
            deLisboa(segunda, "12:00"),
            deLisboa(domingo, "12:00"),
          )}
        </strong>
        <span className={emDireto ? "direto direto-ligado" : "direto"}>
          {emDireto ? "Em direto" : "A ligar..."}
        </span>
      </div>

      {ocupacao ? (
        <GrelhaSemanal
          key={segunda} // semana nova, grelha nova: volta a escolher o dia do telemóvel
          segunda={segunda}
          ocupados={ocupacao.ocupados}
          minhas={ocupacao.minhas}
          agora={agora}
          bloqueada={!recurso.ativo || utilizador?.papel === "ADMIN"}
          aoEscolher={aoEscolher}
        />
      ) : erro ? (
        // Mudou de semana e o pedido falhou: sem isto ficava "A carregar..." para sempre.
        <EstadoErro erro={erro} aoTentarDeNovo={recarregar} />
      ) : (
        <Carregando />
      )}
      <p>
        {utilizador?.papel === "ADMIN"
          ? "O técnico gere os recursos e não faz reservas."
          : "Clique num bloco livre para reservar. As riscas são horas que já não se podem reservar."}
      </p>

      {escolha && (
        <FormularioReserva
          recurso={recurso}
          dia={escolha.dia}
          hora={escolha.hora}
          precisaAprovacao={
            recurso.requerAprovacao && utilizador?.papel === "ESTUDANTE"
          }
          aoFechar={fecharFormulario}
          aoReservar={aoReservar}
        />
      )}
      <Notificacao
        mensagem={aviso}
        tipo="sucesso"
        aoFechar={() => setAviso("")}
      />
    </>
  );
}
