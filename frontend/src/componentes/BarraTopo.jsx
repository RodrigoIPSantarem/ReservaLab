import { Link } from "react-router-dom";
import "../estilos/barratopo.css";
export default function BarraTopo() {
  return (
    <nav>
      <Link to="/" className="logo">
        ReservaLab
      </Link>
      <ul className="links">
        <li>
          <Link to="/entrar">Entrar</Link>
        </li>
        <li>
          <Link to="/registo">Registo</Link>
        </li>
      </ul>
    </nav>
  );
}
