import { useEffect, useState } from "react";
import { Requisicao } from "../servicos/api.js";
import Botao from "../componentes/Botao.jsx";
import Carregando from "../componentes/Carregando.jsx";
import EstadoErro from "../componentes/EstadoErro.jsx";
import EstadoVazio from "../componentes/EstadoVazio.jsx";
import CampoTexto from "../componentes/CampoTexto.jsx";
import CampoSelecao from "../componentes/CampoSelecao.jsx";
import Tabela from "../componentes/Tabela.jsx";
import Paginacao from "../componentes/Paginacao.jsx";
import Notificacao from "../componentes/Notificacao.jsx";
import Modal from "../componentes/Modal.jsx";
import { enviar, errosPorCampo } from "../servicos/pedidos.js";
import "../estilos/gestaorecurso.css";

export default function GestaoRecurso() {
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [pesquisa, setPesquisa] = useState("");
  const [tipo, setTipo] = useState("");
  const recarregar = () => {
    setErro("");
    setVersao((anterior) => anterior + 1);
  };
  const [aviso, setAviso] = useState("");
  const [modalAberto, setModalAberto] = useState(false);
  const [aEditar, setAEditar] = useState(null);
  const [form, setForm] = useState({
    nome: "",
    tipo: "SALA",
    descricao: "",
    localizacao: "",
    capacidade: "",
    requerAprovacao: false,
  });
  const [erroForm, setErroForm] = useState("");
  const [errosForm, setErrosForm] = useState({});
  const [aGuardar, setAGuardar] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams({ pagina });
    if (tipo) params.set("tipo", tipo);
    if (pesquisa.trim()) params.set("pesquisa", pesquisa.trim());
    let abandonado = false; // para uma resposta antiga não tapar a pesquisa mais recente
    Requisicao(`/recursos?${params}`)
      .then((resposta) => {
        if (abandonado) return;
        setLista(resposta);
        setErro("");
      })
      .catch((falha) => {
        if (!abandonado) setErro(falha.message);
      });
    return () => {
      abandonado = true;
    };
  }, [pagina, tipo, pesquisa, versao]);
  async function alternarAtivo(recurso) {
    try {
      await enviar(
        `/recursos/${recurso.id}`,
        { ativo: !recurso.ativo },
        "PATCH",
      );
      setAviso("Recurso alterado.");
      recarregar();
    } catch (erro) {
      setErro(erro.message);
    }
  }
  function novoRecurso() {
    setAEditar(null);
    setForm({
      nome: "",
      tipo: "SALA",
      descricao: "",
      localizacao: "",
      capacidade: "",
      requerAprovacao: false,
    });
    setErroForm("");
    setErrosForm({});
    setModalAberto(true);
  }
  function editarRecurso(recurso) {
    setAEditar(recurso);
    setForm({
      nome: recurso.nome,
      tipo: recurso.tipo,
      descricao: recurso.descricao ?? "",
      localizacao: recurso.localizacao ?? "",
      capacidade: String(recurso.capacidade ?? ""),
      requerAprovacao: recurso.requerAprovacao,
    });
    setErroForm("");
    setErrosForm({});
    setModalAberto(true);
  }
  async function guardar(e) {
    e.preventDefault();
    const dados = {
      nome: form.nome,
      descricao: form.descricao,
      localizacao: form.localizacao,
      requerAprovacao: form.requerAprovacao,
    };
    if (!aEditar) dados.tipo = form.tipo;
    if (form.tipo === "SALA")
      dados.capacidade =
        form.capacidade === "" ? null : Number(form.capacidade);
    setAGuardar(true);
    try {
      if (aEditar) {
        await enviar(`/recursos/${aEditar.id}`, dados, "PATCH");
        setAviso("Recurso atualizado.");
      } else {
        await enviar(`/recursos`, dados, "POST");
        setAviso("Recurso criado.");
      }
      setModalAberto(false);
      recarregar();
    } catch (erro) {
      setErrosForm(errosPorCampo(erro));
      setErroForm(erro.message);
    } finally {
      setAGuardar(false);
    }
  }
  const colunas = [
    { titulo: "Nome", render: (item) => item.nome },
    { titulo: "Tipo", render: (item) => item.tipo },
    {
      titulo: "Descrição",
      render: (item) => (item.descricao ? item.descricao : ""),
    },
    {
      titulo: "Localização",
      render: (item) => (item.localizacao ? item.localizacao : ""),
    },
    {
      titulo: "Capacidade",
      render: (item) => (item.capacidade ? item.capacidade : ""),
    },
    {
      titulo: "Requer aprovação?",
      render: (item) => (item.requerAprovacao ? "Sim" : "Não"),
    },
    { titulo: "Ativo", render: (item) => (item.ativo ? "Sim" : "Não") },
    {
      titulo: "Ações",
      render: (item) => (
        <>
          <Botao
            acao={() => alternarAtivo(item)}
            texto={item.ativo ? "Desativar" : "Ativar"}
          />{" "}
          <Botao acao={() => editarRecurso(item)} texto="Editar" />
        </>
      ),
    },
  ];
  return (
    <>
      <title>Gestão de recursos - ReservaLab</title>
      <h1>Gestão de recursos</h1>
      <CampoTexto
        id="pesquisa"
        etiqueta="Pesquisa"
        valor={pesquisa}
        aoMudar={(novo) => {
          setPesquisa(novo);
          setPagina(1);
        }}
      />
      <CampoSelecao
        id="tipo"
        etiqueta="Tipo"
        valor={tipo}
        opcoes={[
          { id: "", nome: "Todos" },
          { id: "SALA", nome: "Sala" },
          { id: "EQUIPAMENTO", nome: "Equipamento" },
        ]}
        aoMudar={(novo) => {
          setTipo(novo);
          setPagina(1);
        }}
      />
      {erro && <EstadoErro erro={erro} aoTentarDeNovo={recarregar} />}
      {!erro && !lista && <Carregando />}
      {lista && lista.dados.length === 0 && (
        <EstadoVazio mensagem="Nenhum recurso encontrado." />
      )}
      <Botao acao={() => novoRecurso()} texto="Novo recurso" />
      {!erro && lista && lista.dados.length !== 0 && (
        <div className="tabela-recursos">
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
          titulo={aEditar ? "Editar recurso" : "Novo recurso"}
          aoFechar={() => setModalAberto(false)}
        >
          <form onSubmit={guardar}>
            <CampoTexto
              id="nome"
              etiqueta="Nome"
              valor={form.nome}
              erro={errosForm.nome}
              obrigatorio
              aoMudar={(novo) => setForm({ ...form, nome: novo })}
            />
            {!aEditar && (
              <CampoSelecao
                id="tipos"
                etiqueta="Tipo"
                valor={form.tipo}
                erro={errosForm.tipo}
                aoMudar={(novo) => setForm({ ...form, tipo: novo })}
                opcoes={[
                  { id: "SALA", nome: "Sala" },
                  { id: "EQUIPAMENTO", nome: "Equipamento" },
                ]}
              />
            )}
            <CampoTexto
              id="descricao"
              etiqueta="Descrição"
              erro={errosForm.descricao}
              valor={form.descricao}
              aoMudar={(novo) => setForm({ ...form, descricao: novo })}
            />
            <CampoTexto
              id="localizacao"
              etiqueta="Localização"
              erro={errosForm.localizacao}
              valor={form.localizacao}
              aoMudar={(novo) => setForm({ ...form, localizacao: novo })}
            />
            {form.tipo == "SALA" && (
              <CampoTexto
                id="capacidade"
                tipo="number"
                etiqueta="Capacidade"
                erro={errosForm.capacidade}
                obrigatorio
                valor={form.capacidade}
                aoMudar={(novo) => setForm({ ...form, capacidade: novo })}
              />
            )}
            <label>
              <input
                type="checkbox"
                checked={form.requerAprovacao}
                onChange={(e) =>
                  setForm({ ...form, requerAprovacao: e.target.checked })
                }
              />{" "}
              Requer aprovação
            </label>
            <br />
            <Botao tipo="submit" desativado={aGuardar} texto="Guardar" />
            <br />
            {erroForm && <EstadoErro erro={erroForm} />}
          </form>
        </Modal>
      )}
    </>
  );
}
