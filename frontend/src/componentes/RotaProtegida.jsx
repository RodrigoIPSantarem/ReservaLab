// Só mostra a página a quem a pode ver. Exemplo, no App.jsx:
//   <RotaProtegida papeis={["ADMIN"]}><PedidosPendentes /></RotaProtegida>
// Isto é só para comodidade: quem protege os dados é sempre a API.
import { Navigate, useLocation } from "react-router-dom";
import { useSessao } from "../contexto/SessaoContexto.js";
import Carregando from "./Carregando.jsx";
import EstadoErro from "./EstadoErro.jsx";

export default function RotaProtegida({ papeis, children }) {
  const { utilizador, aCarregar } = useSessao();
  const { pathname } = useLocation();

  // Sem esta espera, quem fizesse F5 era mandado para o login mesmo com sessão aberta.
  if (aCarregar) return <Carregando />;

  // Guarda a página onde a pessoa queria ir, para voltar a ela depois do login.
  if (!utilizador)
    return <Navigate to="/entrar" state={{ de: pathname }} replace />;

  if (!papeis.includes(utilizador.papel)) {
    return <EstadoErro erro="Não tem permissão para ver esta página." />;
  }
  return children;
}
