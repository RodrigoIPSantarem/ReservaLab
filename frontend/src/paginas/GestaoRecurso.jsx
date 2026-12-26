import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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
import {enviar, errosPorCampo} from "../servicos/pedidos.js";
import { useNavigate } from "react-router-dom";

export default function GestaoRecurso() {
  const navigate = useNavigate();
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [pesquisa, setPesquisa] = useState("");
  const [tipo, setTipo] = useState("");
  const recarregar = () => setVersao((anterior) => anterior + 1);
  const [aviso, setAviso] = useState("");
  const [modalAberto, setModalAberto] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams({ pagina });
    if (tipo) params.set("tipo", tipo);
    if (pesquisa.trim()) params.set("pesquisa", pesquisa.trim());
    Requisicao(`/recursos?${params}`)
      .then((resposta) => {
        setLista(resposta);
        setErro("");
      })
      .catch((falha) => setErro(falha.message));
  }, [pagina, tipo, pesquisa, versao]);
  async function alternarAtivo(recurso) {
    try {
      await enviar(`/recursos/${recurso.id}`, { ativo: !recurso.ativo }, "PATCH");
      setAviso("Recurso alterado.");
      recarregar();
    } catch(erro) {
      setErro(erro.message);
    }
  }
  const colunas = [
    { titulo: "Nome", render: (item) => (item.nome) },
    { titulo: "Tipo", render: (item) => (item.tipo) },
    { titulo: "Descrição", render: (item) => (item.descricao ? item.descricao : "") },
    { titulo: "Localização", render: (item) => (item.localizacao ? item.localizacao : "") },
    { titulo: "Capacidade", render: (item) => (item.capacidade ? item.capacidade : "") },
    { titulo: "Requer aprovação?", render: (item) => (item.requerAprovacao ? "Sim" : "Não") },
    { titulo: "Ativo", render: (item) => (item.ativo ? "Sim" : "Não") },
    { titulo: "Ações", render: (item) => <Botao acao={() => alternarAtivo(item)} texto={item.ativo ? "Desativar" : "Ativar"} /> },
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
      {!lista && <Carregando />}
      {lista && lista.dados.length === 0 && (
        <EstadoVazio mensagem="Nenhum recurso encontrado." />
      )}
      <Botao acao={() => novoRecurso()} texto="Novo recurso" />
      {!erro &&
        lista &&
        lista.dados.length !== 0 &&
        <Tabela colunas={colunas} linhas={lista.dados} />
      }
      {!erro && lista && (
        <Paginacao
          totalPaginas={Math.ceil(lista.total / lista.limite)}
          pagina={pagina}
          aoMudarPagina={setPagina}
        />
      )}
      {aviso && <Notificacao mensagem={aviso} tipo="sucesso" aoFechar={() => setAviso("")} />}
      {modalAberto &&
        <Modal aberto={modalAberto} titulo={aEditar ? "Editar recurso" : "Novo recurso"} aoFechar={() => setModalAberto(false)}>
        </Modal>
      }      
    </>
  );
}
