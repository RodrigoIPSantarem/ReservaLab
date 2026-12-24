import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import Botao from '../componentes/Botao.jsx';
export default function Erro404() {
  const navigate=useNavigate();
  return (
    <div>
      <title>404 - ReservaLab</title>
      <h1>Erro 404</h1>
      <p>Página não encontrada.</p>
      <Botao texto="Regressar à página inicial" acao="() => navigate('/')"/>
    </div>
  );
}