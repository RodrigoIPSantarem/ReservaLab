// Página para criar conta. Depois de criada, entra logo.
import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useSessao } from "../contexto/SessaoContexto.js";
import { enviar, errosPorCampo } from "../servicos/pedidos.js";
import Botao from "../componentes/Botao.jsx";
import CampoTexto from "../componentes/CampoTexto.jsx";
import Cartao from "../componentes/Cartao.jsx";
import EstadoErro from "../componentes/EstadoErro.jsx";
import "../estilos/formulario.css";

// Verifica antes de enviar, para a pessoa ter resposta imediata.
// A API volta a verificar tudo, porque o browser pode ser contornado.
function validar({ nome, password, repetida }) {
  const erros = {};
  if (nome.trim().length < 2)
    erros.nome = "O nome tem de ter pelo menos 2 caracteres.";
  if (password.length < 10) {
    erros.password = "A palavra-passe tem de ter pelo menos 10 caracteres.";
  }
  if (repetida !== password)
    erros.repetida = "As palavras-passe não são iguais.";
  return erros;
}

export default function Registo() {
  const { utilizador, entrar } = useSessao();
  const { state } = useLocation();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repetida, setRepetida] = useState("");
  const [erros, setErros] = useState({}); // um texto por campo
  const [erroGeral, setErroGeral] = useState("");
  const [aEnviar, setAEnviar] = useState(false);

  if (utilizador) return <Navigate to={state?.de ?? "/"} replace />;

  async function aoSubmeter(evento) {
    evento.preventDefault();
    const encontrados = validar({ nome, password, repetida });
    setErros(encontrados);
    setErroGeral("");
    if (Object.keys(encontrados).length > 0) return;

    setAEnviar(true);
    try {
      // Não se envia o papel: a API cria sempre um ESTUDANTE.
      await enviar("/auth/registo", { nome, email, password });
      await entrar(email, password);
    } catch (falha) {
      setErros(errosPorCampo(falha));
      setErroGeral(falha.message);
      setAEnviar(false);
    }
  }

  return (
    <div className="pagina-formulario">
      <title>Criar conta - ReservaLab</title>
      <h1>Criar conta</h1>
      <Cartao>
        <form className="formulario" onSubmit={aoSubmeter}>
          <CampoTexto
            id="nome"
            etiqueta="Nome"
            valor={nome}
            aoMudar={setNome}
            erro={erros.nome}
            obrigatorio
          />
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
            etiqueta="Palavra-passe (mínimo 10 caracteres)"
            tipo="password"
            valor={password}
            aoMudar={setPassword}
            erro={erros.password}
            obrigatorio
          />
          <CampoTexto
            id="repetida"
            etiqueta="Repetir palavra-passe"
            tipo="password"
            valor={repetida}
            aoMudar={setRepetida}
            erro={erros.repetida}
            obrigatorio
          />
          {erroGeral && <EstadoErro erro={erroGeral} />}
          <Botao
            tipo="submit"
            texto={aEnviar ? "A criar conta..." : "Criar conta"}
            desativado={aEnviar}
          />
        </form>
      </Cartao>
      <p>
        Já tem conta?{" "}
        <Link to="/entrar" state={state}>
          Entrar
        </Link>
      </p>
    </div>
  );
}
