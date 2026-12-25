// Página do técnico para ver as contas e mudar o papel de cada uma.
// É a única forma de alguém passar a DOCENTE, porque o registo cria sempre ESTUDANTE.
import { useEffect, useState } from "react";
import { useSessao } from "../contexto/SessaoContexto.js";
import { Requisicao } from "../servicos/api.js";
import { enviar } from "../servicos/pedidos.js";
import Botao from "../componentes/Botao.jsx";
import CampoSelecao from "../componentes/CampoSelecao.jsx";
import Carregando from "../componentes/Carregando.jsx";
import Cartao from "../componentes/Cartao.jsx";
import EstadoErro from "../componentes/EstadoErro.jsx";
import Modal from "../componentes/Modal.jsx";
import Notificacao from "../componentes/Notificacao.jsx";
import Paginacao from "../componentes/Paginacao.jsx";
import Tabela from "../componentes/Tabela.jsx";
import "../estilos/formulario.css";
import "../estilos/utilizadores.css";

// O id é o que a API entende. O nome é o que a pessoa lê.
const PAPEIS = [
  { id: "ESTUDANTE", nome: "Estudante" },
  { id: "DOCENTE", nome: "Docente" },
  { id: "ADMIN", nome: "Técnico" },
];

function nomeDoPapel(papel) {
  return PAPEIS.find(({ id }) => id === papel).nome;
}

export default function Utilizadores() {
  const { utilizador: eu } = useSessao();
  const [pagina, setPagina] = useState(1);
  const [lista, setLista] = useState(null); // a resposta da API: { dados, total, limite, ... }
  const [erro, setErro] = useState("");
  const [aMudar, setAMudar] = useState(null); // a conta aberta na janela
  const [papelNovo, setPapelNovo] = useState("");
  const [erroMudar, setErroMudar] = useState("");
  const [aEnviar, setAEnviar] = useState(false);
  const [aviso, setAviso] = useState("");
  // Somar 1 a este número volta a pedir a lista (o mesmo truque do Recurso.jsx).
  const [versao, setVersao] = useState(0);
  const recarregar = () => setVersao((anterior) => anterior + 1);

  useEffect(() => {
    let abandonado = false; // para ignorar a resposta se entretanto se mudou de página
    Requisicao(`/utilizadores?pagina=${pagina}`)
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
  }, [pagina, versao]);

  function abrir(conta) {
    setAMudar(conta);
    setPapelNovo(conta.papel);
    setErroMudar("");
  }

  async function aoSubmeter(evento) {
    evento.preventDefault();
    setErroMudar("");
    setAEnviar(true);
    try {
      const conta = await enviar(
        `/utilizadores/${aMudar.id}/papel`,
        { papel: papelNovo },
        "PATCH",
      );
      setAMudar(null);
      setAviso(`${conta.nome} passou a ${nomeDoPapel(conta.papel)}.`);
      recarregar();
    } catch (falha) {
      setErroMudar(falha.message);
    } finally {
      setAEnviar(false); // corre sempre, corra bem ou mal
    }
  }

  if (erro) return <EstadoErro erro={erro} aoTentarDeNovo={recarregar} />;
  if (!lista) return <Carregando />;

  const colunas = [
    { chave: "nome", titulo: "Nome" },
    { chave: "email", titulo: "Email" },
    {
      chave: "papel",
      titulo: "Papel",
      render: (conta) => nomeDoPapel(conta.papel),
    },
    {
      chave: "acao",
      titulo: "Ação",
      // A API não deixa mudar o próprio papel, para nunca ficar o sistema sem técnico.
      render: (conta) =>
        conta.id === eu.id ? (
          "É a sua conta"
        ) : (
          <Botao texto="Mudar" acao={() => abrir(conta)} />
        ),
    },
  ];

  return (
    <>
      <title>Utilizadores - ReservaLab</title>
      <h1>Utilizadores</h1>
      <Cartao>
        <div className="tabela-utilizadores">
          <Tabela colunas={colunas} linhas={lista.dados} />
        </div>
      </Cartao>
      <Paginacao
        pagina={pagina}
        totalPaginas={Math.ceil(lista.total / lista.limite)}
        aoMudarPagina={setPagina}
      />

      <Modal
        aberto={aMudar !== null}
        titulo="Mudar papel"
        aoFechar={() => setAMudar(null)}
      >
        <p>{aMudar?.nome}</p>
        <form className="formulario" onSubmit={aoSubmeter}>
          <CampoSelecao
            id="papel"
            etiqueta="Papel"
            opcoes={PAPEIS}
            valor={papelNovo}
            aoMudar={setPapelNovo}
          />
          <p>
            A mudança é imediata, mesmo que a pessoa já tenha a sessão aberta.
          </p>
          {erroMudar && <EstadoErro erro={erroMudar} />}
          <Botao
            tipo="submit"
            texto={aEnviar ? "A guardar..." : "Guardar"}
            // Se o papel é o mesmo, não há nada para guardar.
            desativado={aEnviar || papelNovo === aMudar?.papel}
          />
        </form>
      </Modal>
      <Notificacao
        mensagem={aviso}
        tipo="sucesso"
        aoFechar={() => setAviso("")}
      />
    </>
  );
}
