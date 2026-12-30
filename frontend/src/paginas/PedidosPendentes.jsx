import { useEffect, useState } from "react";
import { Requisicao } from "../servicos/api.js";
import Botao from "../componentes/Botao.jsx";
import Carregando from "../componentes/Carregando.jsx";
import EstadoErro from "../componentes/EstadoErro.jsx";
import EstadoVazio from "../componentes/EstadoVazio.jsx";
import CampoTexto from "../componentes/CampoTexto.jsx";
import Tabela from "../componentes/Tabela.jsx";
import Paginacao from "../componentes/Paginacao.jsx";
import Notificacao from "../componentes/Notificacao.jsx";
import Modal from "../componentes/Modal.jsx";
import { enviar, errosPorCampo } from "../servicos/pedidos.js";
import "../estilos/pedidospendentes.css";

// Hora de Lisboa, como no resto do site, mesmo que o computador esteja noutro fuso.
function dataEHora(data) {
  return new Date(data).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon" });
}

export default function PedidosPendentes() {
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);
  const [pagina, setPagina] = useState(1);
  const recarregar = () => {
    setErro("");
    setVersao((anterior) => anterior + 1);
  };
  const [aviso, setAviso] = useState("");
  const [modalAberto, setModalAberto] = useState(false);
  const [form, setForm] = useState({
    id: "",
    motivo: "",
  });
  const [erroForm, setErroForm] = useState("");
  const [errosForm, setErrosForm] = useState({});
  const [aRejeitar, setARejeitar] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams({ pagina });
    params.set("estado", "PENDENTE");
    Requisicao(`/reservas?${params}`)
      .then((resposta) => {
        setLista(resposta);
        setErro("");
      })
      .catch((falha) => setErro(falha.message));
  }, [pagina, versao]);
  // Se este era o único pedido da página, volta à anterior, senão a lista ficava vazia.
  // Mudar de página já pede os dados outra vez.
  function atualizarLista() {
    if (lista.dados.length === 1 && pagina > 1) setPagina(pagina - 1);
    else recarregar();
  }
  async function aprovar(reserva) {
    try {
      await enviar(`/reservas/${reserva.id}/aprovar`, {}, "POST");
      setAviso("Pedido aprovado.");
      atualizarLista();
    } catch (erro) {
      setErro(erro.message);
    }
  }
  function rejeitarPedido(reserva) {
    setForm({
      id: reserva.id,
      motivo: "",
    });
    setErroForm("");
    setErrosForm({});
    setModalAberto(true);
  }
  async function rejeitar(e) {
    e.preventDefault();
    const dados = {
      motivo: form.motivo,
    };
    setARejeitar(true);
    try {
      await enviar(`/reservas/${form.id}/rejeitar`, dados, "POST");
      setAviso("Pedido rejeitado.");
      setModalAberto(false);
      atualizarLista();
    } catch (erro) {
      setErrosForm(errosPorCampo(erro));
      setErroForm(erro.message);
    } finally {
      setARejeitar(false);
    }
  }
  const colunas = [
    { titulo: "Nome do recurso", render: (item) => item.recurso.nome },
    { titulo: "Utilizador", render: (item) => item.utilizador.nome },
    {
      titulo: "Início",
      render: (item) => dataEHora(item.inicio),
    },
    {
      titulo: "Fim",
      render: (item) => dataEHora(item.fim),
    },
    {
      titulo: "Número de pessoas",
      render: (item) => (item.numPessoas ? item.numPessoas : ""),
    },
    {
      titulo: "Finalidade",
      render: (item) => (item.finalidade ? item.finalidade : ""),
    },
    {
      titulo: "Criado em",
      render: (item) => dataEHora(item.criadoEm),
    },
    {
      titulo: "Ações",
      render: (item) => (
        <>
          <Botao acao={() => aprovar(item)} texto="Aprovar" />{" "}
          <Botao acao={() => rejeitarPedido(item)} texto="Rejeitar" />
        </>
      ),
    },
  ];
  return (
    <>
      <title>Pedidos pendentes - ReservaLab</title>
      <h1>Pedidos pendentes</h1>
      {erro && <EstadoErro erro={erro} aoTentarDeNovo={recarregar} />}
      {!erro && !lista && <Carregando />}
      {lista && lista.dados.length === 0 && (
        <EstadoVazio mensagem="Não há pedidos pendentes." />
      )}
      {!erro && lista && lista.dados.length !== 0 && (
        <div className="tabela-pedidos">
          <Tabela colunas={colunas} linhas={lista.dados} />
        </div>
      )}
      {!erro && lista && (
        <Paginacao
          totalPaginas={Math.ceil(lista.total / lista.limite)}
          pagina={pagina}
          aoMudarPagina={setPagina}
        />
      )}
      {aviso && (
        <Notificacao
          mensagem={aviso}
          tipo="sucesso"
          aoFechar={() => setAviso("")}
        />
      )}
      {modalAberto && (
        <Modal
          aberto={modalAberto}
          titulo="Rejeitar pedido"
          aoFechar={() => setModalAberto(false)}
        >
          <form onSubmit={rejeitar}>
            <CampoTexto
              id="motivo"
              etiqueta="Motivo (obrigatório)"
              valor={form.motivo}
              erro={errosForm.motivo}
              obrigatorio
              aoMudar={(novo) => setForm({ ...form, motivo: novo })}
            />
            <br />
            <Botao tipo="submit" desativado={aRejeitar} texto="Rejeitar" />
            <br />
            {erroForm && <EstadoErro erro={erroForm} />}
          </form>
        </Modal>
      )}
    </>
  );
}
