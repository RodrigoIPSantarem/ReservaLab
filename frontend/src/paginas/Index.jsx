import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Requisicao } from "../servicos/api.js";
import Botao from "../componentes/Botao.jsx";
import Carregando from "../componentes/Carregando.jsx";
import EstadoErro from "../componentes/EstadoErro.jsx";
import EstadoVazio from "../componentes/EstadoVazio.jsx";
import CampoTexto from "../componentes/CampoTexto.jsx";
import CampoSelecao from "../componentes/CampoSelecao.jsx";
import Cartao from "../componentes/Cartao.jsx";
import Paginacao from "../componentes/Paginacao.jsx";

export default function Index() {
  const navigate = useNavigate();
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
  return (
    <>
      <title>Catálogo - ReservaLab</title>
      <h1>Catálogo</h1>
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
      {!erro &&
        lista &&
        lista.dados.length !== 0 &&
        lista.dados.map((recurso) => (
          <Cartao key={recurso.id}>
            <p>
              {recurso.nome}, {recurso.tipo}
              {recurso.descricao && <>, {recurso.descricao}</>}
              {recurso.localizacao && <>, {recurso.localizacao}</>}
              {recurso.capacidade && <>, Capacidade: {recurso.capacidade}</>}
              {recurso.requerAprovacao && <>, Requer aprovação</>},{" "}
              {recurso.ativo ? <>Ativo</> : <>Inativo</>}
            </p>{" "}
            <Botao
              acao={() => navigate(`/recursos/${recurso.id}`)}
              texto="Ver disponibilidade"
            />
          </Cartao>
        ))}
      {!erro && lista && (
        <Paginacao
          totalPaginas={Math.ceil(lista.total / lista.limite)}
          pagina={pagina}
          aoMudarPagina={setPagina}
        />
      )}
    </>
  );
}
