// Barra do topo. As ligações mudam conforme haja sessão e conforme o papel.
import { Link } from "react-router-dom";
import { useSessao } from "../contexto/SessaoContexto.js";
import Botao from "./Botao.jsx";
import "../estilos/barratopo.css";

const NOMES_DOS_PAPEIS = {
  ESTUDANTE: "Estudante",
  DOCENTE: "Docente",
  ADMIN: "Técnico",
};

export default function BarraTopo() {
  const { utilizador, aCarregar, sair } = useSessao();

  return (
    <nav>
      <Link to="/" className="logo">
        ReservaLab
      </Link>
      {/* Enquanto não se sabe se há sessão, não mostra nada, para as ligações não piscarem. */}
      {!aCarregar && !utilizador && (
        <ul className="links">
          <li>
            <Link to="/entrar">Entrar</Link>
          </li>
          <li>
            <Link to="/registo">Registo</Link>
          </li>
        </ul>
      )}
      {utilizador && (
        <ul className="links">
          {/* O técnico não faz reservas, por isso não tem esta página. */}
          {utilizador.papel !== "ADMIN" && (
            <li>
              <Link to="/as-minhas-reservas">As minhas reservas</Link>
            </li>
          )}
          {utilizador.papel === "ADMIN" && (
            <li>
              <Link to="/admin/utilizadores">Utilizadores</Link>
            </li>
          )}
          {utilizador.papel === "ADMIN" && (
            <li>
              <Link to="/admin/recursos">Recursos</Link>
            </li>
          )}
          {utilizador.papel === "ADMIN" && (
            <li>
              <Link to="/admin/pedidos">Pedidos</Link>
            </li>
          )}
          <li>
            <strong>{utilizador.nome}</strong>{" "}
            {NOMES_DOS_PAPEIS[utilizador.papel]}
          </li>
          <li>
            <Botao texto="Sair" acao={sair} />
          </li>
        </ul>
      )}
    </nav>
  );
}
