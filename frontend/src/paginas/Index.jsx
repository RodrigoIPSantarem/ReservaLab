import { useNavigate } from 'react-router-dom';
import Botao from '../componentes/Botao.jsx';
export default function Index() {
  const navigate=useNavigate();
  return (
    <div>
      <title>ReservaLab</title>
      <h1>ReservaLab</h1>
      <><Botao texto="Entrar" acao={() => navigate('/entrar')}/> <Botao texto="Registo" acao={() => navigate('/registo')}/></>
    </div>
  );
}