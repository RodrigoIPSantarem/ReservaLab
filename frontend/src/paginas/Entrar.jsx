// Página de login.
import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useSessao } from "../contexto/SessaoContexto.js";
import { errosPorCampo } from "../servicos/pedidos.js";
import Botao from "../componentes/Botao.jsx";
import CampoTexto from "../componentes/CampoTexto.jsx";
import Cartao from "../componentes/Cartao.jsx";
import EstadoErro from "../componentes/EstadoErro.jsx";
import "../estilos/formulario.css";

export default function Entrar() {
  const { utilizador, entrar } = useSessao();
  const { state } = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [erro, setErro] = useState(null);
  const [aEnviar, setAEnviar] = useState(false);

  // Já tem sessão, ou acabou de entrar: volta à página onde queria ir, ou ao início.
  if (utilizador) return <Navigate to={state?.de ?? "/"} replace />;

  async function aoSubmeter(evento) {
    evento.preventDefault(); // sem isto, o browser recarregava a página
    setErro(null);
    setAEnviar(true);
    try {
      await entrar(email, password);
    } catch (falha) {
      setErro(falha);
      setPassword("");
      setAEnviar(false);
    }
  }

  const erros = erro ? errosPorCampo(erro) : {};

  return (
    <div className="pagina-formulario">
      <title>Entrar - ReservaLab</title>
      <h1>Entrar</h1>
      <Cartao>
        <form className="formulario" onSubmit={aoSubmeter}>
          <CampoTexto
            id="email"
            etiqueta="Email"
            tipo="email"
            valor={email}
            aoMudar={setEmail}
            erro={erros.email}
            obrigatorio
          />
          <CampoTexto
            id="password"
            etiqueta="Palavra-passe"
            tipo="password"
            valor={password}
            aoMudar={setPassword}
            erro={erros.password}
            obrigatorio
          />
          {erro && <EstadoErro erro={erro.message} />}
          <Botao
            tipo="submit"
            texto={aEnviar ? "A entrar..." : "Entrar"}
            desativado={aEnviar}
          />
        </form>
      </Cartao>
      <p>
        {/* Leva o "de" consigo, para quem cria conta também voltar à página onde estava. */}
        Ainda não tem conta?{" "}
        <Link to="/registo" state={state}>
          Criar conta
        </Link>
      </p>
      <p>
        <Link to="/">Ver o catálogo sem entrar</Link>
      </p>
    </div>
  );
}
